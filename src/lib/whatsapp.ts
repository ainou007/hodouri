import { Linking } from 'react-native';

import { normalizePhoneNumber } from '@/database';

export type WhatsAppOpenResult =
  | { ok: true; url: string }
  | { ok: false; reason: 'missing_phone' | 'invalid_phone' | 'unavailable' | 'failed'; message: string };

/**
 * Builds a sanitized WhatsApp Click-to-Chat URL (manual send by the operator).
 */
export function buildWhatsAppClickToChatUrl(rawPhone: string, message: string): string {
  const normalized = normalizePhoneNumber(rawPhone);
  const waPhone = normalized.startsWith('+') ? normalized.slice(1) : normalized;
  const encodedText = encodeURIComponent(message.trim());
  return `https://wa.me/${waPhone}?text=${encodedText}`;
}

export async function openWhatsAppClickToChat(
  rawPhone: string,
  message: string
): Promise<WhatsAppOpenResult> {
  if (!rawPhone.trim()) {
    return {
      ok: false,
      reason: 'missing_phone',
      message: 'Aucun numéro WhatsApp administrateur n’est configuré pour cette installation.',
    };
  }

  let url: string;
  try {
    url = buildWhatsAppClickToChatUrl(rawPhone, message);
  } catch {
    return {
      ok: false,
      reason: 'invalid_phone',
      message: 'Le numéro WhatsApp configuré est invalide.',
    };
  }

  try {
    const supported = await Linking.canOpenURL(url);
    if (!supported) {
      return {
        ok: false,
        reason: 'unavailable',
        message: 'WhatsApp ou un navigateur compatible est introuvable sur cet appareil.',
      };
    }
    await Linking.openURL(url);
    return { ok: true, url };
  } catch {
    return {
      ok: false,
      reason: 'failed',
      message: 'Impossible d’ouvrir WhatsApp sur cet appareil.',
    };
  }
}
