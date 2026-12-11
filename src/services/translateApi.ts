import api from './api';

/**
 * Machine-translate English texts to Arabic (POST /v1/translate/arabic).
 * Returns only the fields that could be translated; the admin reviews and
 * edits the Arabic before saving.
 */
export async function translateToArabic(
  fields: Record<string, string>,
): Promise<Record<string, string>> {
  const nonEmpty = Object.fromEntries(
    Object.entries(fields).filter(([, value]) => value && value.trim().length > 0),
  );
  if (Object.keys(nonEmpty).length === 0) return {};

  const response = await api.post('/v1/translate/arabic', { fields: nonEmpty });
  const translations = response.data?.data?.translations ?? response.data?.translations ?? {};
  return translations as Record<string, string>;
}
