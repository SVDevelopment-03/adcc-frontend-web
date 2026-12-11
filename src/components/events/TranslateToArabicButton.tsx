import React, { useState } from 'react';
import { Languages, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { useTranslation } from 'react-i18next';
import { translateToArabic } from '../../services/translateApi';

interface TranslateToArabicButtonProps {
  /** English texts keyed by field, e.g. { title, description }. */
  english: Record<string, string>;
  /** Current Arabic texts with the same keys (to warn before overwriting). */
  arabic: Record<string, string>;
  /** Receives the Arabic translations to put into the Arabic boxes. */
  onTranslated: (translations: Record<string, string>) => void;
}

/**
 * Fills the Arabic boxes with a machine translation of the English ones.
 * Nothing is saved: the admin can edit the Arabic and then save the form.
 */
export function TranslateToArabicButton({ english, arabic, onTranslated }: TranslateToArabicButtonProps) {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(false);

  const handleClick = async () => {
    const hasEnglish = Object.values(english).some((v) => v?.trim());
    if (!hasEnglish) {
      toast.error(t('events.translate.needEnglish', 'Enter the English name or description first.'));
      return;
    }

    // Warn only when an Arabic box holds real Arabic (not empty, not a copy of the English).
    const wouldOverwrite = Object.keys(english).some((key) => {
      const ar = arabic[key]?.trim();
      return !!ar && ar !== english[key]?.trim() && !!english[key]?.trim();
    });
    if (
      wouldOverwrite &&
      !window.confirm(
        t('events.translate.confirmOverwrite', 'This will replace the Arabic text you entered. Continue?'),
      )
    ) {
      return;
    }

    setLoading(true);
    try {
      const translations = await translateToArabic(english);
      if (Object.keys(translations).length === 0) {
        toast.error(t('events.translate.failed', 'Translation is unavailable right now. Please type the Arabic manually.'));
        return;
      }
      onTranslated(translations);
      toast.success(t('events.translate.done', 'Arabic filled in. Review and edit it, then save.'));
    } catch (error: any) {
      // Show why it failed (e.g. permission denied, server unreachable) instead of a generic message.
      const serverMessage: string | undefined = error?.response?.data?.message;
      const reason = serverMessage || (error?.response ? `HTTP ${error.response.status}` : error?.message);
      toast.error(
        `${t('events.translate.failed', 'Translation is unavailable right now. Please type the Arabic manually.')}${
          reason ? ` (${reason})` : ''
        }`,
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={loading}
      className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm border transition-colors disabled:opacity-60"
      style={{ borderColor: '#C12D32', color: '#C12D32', backgroundColor: '#FFF' }}
    >
      {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Languages className="w-4 h-4" />}
      {loading
        ? t('events.translate.loading', 'Translating…')
        : t('events.translate.button', 'Translate to Arabic')}
    </button>
  );
}
