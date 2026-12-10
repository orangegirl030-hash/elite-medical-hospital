export const FAQ_FEEDBACK_STORAGE_KEY = 'elite_faq_feedback_v1';

export interface FaqFeedbackEntry {
  id: string;
  faqId: string;
  questionAr: string;
  questionEn: string;
  helpful: 'yes' | 'no';
  note?: string;
  createdAt: string;
  reviewed: boolean;
}

export function loadFaqFeedback(): FaqFeedbackEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(FAQ_FEEDBACK_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveFaqFeedback(items: FaqFeedbackEntry[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(FAQ_FEEDBACK_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // ignore storage errors
  }
}

export function addFaqFeedback(
  entry: Omit<FaqFeedbackEntry, 'id' | 'createdAt' | 'reviewed'>
): FaqFeedbackEntry[] {
  const nextItem: FaqFeedbackEntry = {
    ...entry,
    id: `faqfb-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    createdAt: new Date().toISOString(),
    reviewed: false,
  };
  const updated = [nextItem, ...loadFaqFeedback()].slice(0, 200);
  saveFaqFeedback(updated);
  return updated;
}

export function toggleFaqFeedbackReviewed(id: string): FaqFeedbackEntry[] {
  const updated = loadFaqFeedback().map((item) =>
    item.id === id ? { ...item, reviewed: !item.reviewed } : item
  );
  saveFaqFeedback(updated);
  return updated;
}

export function deleteFaqFeedback(id: string): FaqFeedbackEntry[] {
  const updated = loadFaqFeedback().filter((item) => item.id !== id);
  saveFaqFeedback(updated);
  return updated;
}
