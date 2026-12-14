import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";

/* eslint-disable @typescript-eslint/no-explicit-any */
declare global {
  interface Window {
    grecaptcha?: any;
    ___grecaptcha_cfg?: any;
    __adccRecaptchaOnload?: () => void;
  }
}

/** Public site key (safe to ship); override per environment with VITE_RECAPTCHA_SITE_KEY. */
export const RECAPTCHA_SITE_KEY: string =
  (import.meta as any).env?.VITE_RECAPTCHA_SITE_KEY || "6LeHKkcuAAAAAEuNISZRkjcZD-ajiRol1LMKxow-";

const SCRIPT_ID = "adcc-recaptcha-script";
let loadedLang = "";
let loading: Promise<void> | null = null;

/**
 * Google fixes the widget language when api.js loads (`hl=`), so switching the
 * site language means dropping the old script and loading it again.
 */
function loadRecaptcha(lang: string): Promise<void> {
  if (loadedLang === lang && loading) return loading;
  document.getElementById(SCRIPT_ID)?.remove();
  delete window.grecaptcha;
  delete window.___grecaptcha_cfg;
  loadedLang = lang;
  loading = new Promise<void>((resolve, reject) => {
    window.__adccRecaptchaOnload = () => resolve();
    const script = document.createElement("script");
    script.id = SCRIPT_ID;
    script.async = true;
    script.defer = true;
    script.src = `https://www.google.com/recaptcha/api.js?onload=__adccRecaptchaOnload&render=explicit&hl=${encodeURIComponent(lang)}`;
    script.onerror = () => {
      loading = null;
      loadedLang = "";
      reject(new Error("reCAPTCHA failed to load"));
    };
    document.head.appendChild(script);
  });
  return loading;
}

export interface RecaptchaCheckboxHandle {
  /** Clears the tick; call after every submit (a token can be verified only once). */
  reset: () => void;
}

interface Props {
  /** "ar" or "en"; the widget is re-created in that language when it changes. */
  lang: string;
  /** Called with the token when ticked, and with null when it expires or resets. */
  onChange: (token: string | null) => void;
}

/** Google reCAPTCHA v2 "I'm not a robot" checkbox. */
export const RecaptchaCheckbox = forwardRef<RecaptchaCheckboxHandle, Props>(function RecaptchaCheckbox(
  { lang, onChange },
  ref,
) {
  const containerRef = useRef<HTMLDivElement>(null);
  const widgetId = useRef<number | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useImperativeHandle(ref, () => ({
    reset: () => {
      if (widgetId.current !== null) window.grecaptcha?.reset(widgetId.current);
      onChangeRef.current(null);
    },
  }));

  useEffect(() => {
    let cancelled = false;
    const container = containerRef.current;
    if (!container) return;

    // A new widget (or language) means any earlier token is gone.
    widgetId.current = null;
    onChangeRef.current(null);
    container.innerHTML = "";
    const target = document.createElement("div");
    container.appendChild(target);

    loadRecaptcha(lang)
      .then(() => {
        if (cancelled || !window.grecaptcha?.render) return;
        widgetId.current = window.grecaptcha.render(target, {
          sitekey: RECAPTCHA_SITE_KEY,
          callback: (token: string) => onChangeRef.current(token),
          "expired-callback": () => onChangeRef.current(null),
          "error-callback": () => onChangeRef.current(null),
        });
      })
      .catch((err) => console.error(err));

    return () => {
      cancelled = true;
    };
  }, [lang]);

  return <div ref={containerRef} className="adcc-recaptcha" style={{ minHeight: 78 }} />;
});
