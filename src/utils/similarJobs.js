const SUGGESTION_STOP_WORDS = new Set([
  'في', 'من', 'على', 'الي', 'إلى', 'عن', 'مع', 'او', 'أو', 'و', 'ال', 'خط', 'قسم', 'عام', 'عامه', 'عامة',
  'of', 'in', 'on', 'at', 'to', 'for', 'and', 'or', 'the', 'a', 'an', 'with'
]);

export function normalizeJobText(str = '') {
  return String(str)
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[\-\/_(),.;:]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function tokenizeJobTitle(str = '') {
  const normalized = normalizeJobText(str);
  if (!normalized) return [];
  const words = normalized.split(' ').map((w) => w.replace(/^ال(?=\S{2,})/, ''));
  return [...new Set(words.filter((w) => w.length >= 2 && !SUGGESTION_STOP_WORDS.has(w)))];
}

export function getSimilarJobs(baseJob, allJobs, excludedIds = new Set(), maxResults = 8) {
  if (!baseJob || !Array.isArray(allJobs) || allJobs.length === 0) return [];

  const baseId = String(baseJob._id);
  const baseNameNorm = normalizeJobText(`${baseJob.nameAr || ''} ${baseJob.name || ''}`);
  const baseTokens = tokenizeJobTitle(`${baseJob.nameAr || ''} ${baseJob.name || ''}`);
  const baseCatId = String(baseJob.categoryId?._id || baseJob.categoryId || '');

  const scored = [];
  for (const job of allJobs) {
    const jId = String(job._id);
    if (jId === baseId || excludedIds.has(jId)) continue;

    const jNameArNorm = normalizeJobText(job.nameAr || '');
    const jNameEnNorm = normalizeJobText(job.name || '');
    const jTokens = tokenizeJobTitle(`${job.nameAr || ''} ${job.name || ''}`);
    if (jTokens.length === 0) continue;

    let tokenMatches = 0;
    let score = 0;

    for (const bt of baseTokens) {
      if (jTokens.includes(bt)) {
        tokenMatches += 1;
        score += 3;
      } else if (bt.length >= 4) {
        const stem = bt.slice(0, Math.min(bt.length, 5));
        if (
          jTokens.some(
            (jt) =>
              jt.length >= 4 &&
              (jt.startsWith(stem) || bt.startsWith(jt.slice(0, Math.min(jt.length, 5))))
          )
        ) {
          tokenMatches += 1;
          score += 2;
        }
      }
    }

    if (tokenMatches === 0) {
      if (
        (jNameArNorm && baseNameNorm.includes(jNameArNorm) && jNameArNorm.length >= 4) ||
        (jNameEnNorm && baseNameNorm.includes(jNameEnNorm) && jNameEnNorm.length >= 4)
      ) {
        score += 2.5;
      } else {
        continue;
      }
    }

    const jCatId = String(job.categoryId?._id || job.categoryId || '');
    if (baseCatId && jCatId === baseCatId) score += 0.5;

    scored.push({ job, score });
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, maxResults).map((s) => s.job);
}
