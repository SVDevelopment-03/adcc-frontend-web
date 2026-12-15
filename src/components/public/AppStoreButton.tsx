import { useTranslation } from "react-i18next";
import { showAppComingSoon } from "../../utils/appStoreLink";

/**
 * `compact`: smaller button for the "Start your ride" band above the footer
 * (shown on every public page); the home page keeps the default size.
 */
export function AppStoreButton({
  type,
  compact = false,
}: {
  type: "google" | "apple";
  compact?: boolean;
}) {
  const { t } = useTranslation();

  return (
    <button
      type="button"
      onClick={showAppComingSoon}
      className={`inline-flex flex-none cursor-pointer items-center justify-center rounded-[100px] border-0 bg-white py-0 text-black no-underline shadow-lg transition-opacity hover:opacity-90 ${
        compact
          ? "h-[44px] w-[138px] gap-2 px-4 sm:h-[50px] sm:w-[160px] sm:px-[18px]"
          : "h-[53px] w-[150px] gap-[10px] px-[26px] sm:h-[57px] sm:w-[180px] sm:px-[20px]"
      }`}
    >
      <img
        src={type === "google" ? "/img/google.png" : "/img/apple.png"}
        alt={
          type === "google"
            ? t("public.footer.googlePlay")
            : t("public.footer.appStore")
        }
        className={`shrink-0 object-contain ${
          compact
            ? "h-[22px] w-[22px] sm:h-[26px] sm:w-[26px]"
            : "h-[27px] w-[27px] sm:h-[31px] sm:w-[29px]"
        }`}
      />

      <span className="flex min-w-0 flex-none flex-col items-start justify-center text-start">
        <span
          className={`font-satoshi block whitespace-nowrap font-semibold uppercase leading-[1.05] text-black/60 ${
            compact ? "text-[7px] sm:text-[8px]" : "text-[8px] sm:text-[9px]"
          }`}
        >
          {type === "google"
            ? t("public.footer.getItOn")
            : t("public.footer.downloadOn")}
        </span>
        <span
          className={`font-satoshi block whitespace-nowrap font-bold leading-[1.1] text-black ${
            compact ? "text-[13px] sm:text-[15px]" : "text-[15px] sm:text-[16px]"
          }`}
        >
          {type === "google"
            ? t("public.footer.googlePlay")
            : t("public.footer.appStore")}
        </span>
      </span>
    </button>
  );
}
