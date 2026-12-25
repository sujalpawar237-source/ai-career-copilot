export const cleanString = (value, max = 500) => {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, max);
};

export const requireString = (value, field, max = 500) => {
  const cleaned = cleanString(value, max);
  if (!cleaned) throw Object.assign(new Error(`${field} is required`), { status: 400 });
  return cleaned;
};

export const optionalString = (value, max = 500) => cleanString(value, max);

export const stringArray = (value, maxItems = 50, maxLength = 120) => {
  if (!Array.isArray(value)) return [];
  return value.map((item) => cleanString(item, maxLength)).filter(Boolean).slice(0, maxItems);
};

export const isValidObjectId = (value) => /^[a-f\d]{24}$/i.test(String(value || ''));
