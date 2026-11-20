// Accepts ["Chess", " reading "] or "Chess, reading" and returns a clean,
// lower-cased, de-duplicated array: ["chess", "reading"].
export const parseInterests = (value) => {
  if (value === undefined || value === null) return [];
  const list = Array.isArray(value) ? value : String(value).split(',');
  const cleaned = list.map((item) => String(item).trim().toLowerCase()).filter(Boolean);
  return [...new Set(cleaned)];
};
