export const STATUS_LABELS = Object.freeze({
  live: '진행 중',
  upcoming: '공개 예정',
  completed: '완결',
});

export function formatStageCode(stageNumber) {
  return `STAGE ${String(stageNumber).padStart(2, '0')}`;
}

export function buildStageQuickStatNodes(stage) {
  const participantLabel =
    stage?.labels?.participant ?? stage?.theme?.labels?.participant ?? '참여자';

  const epSpan = document.createElement('span');
  const epStrong = document.createElement('strong');
  const publishedCount = Number(stage.currentEpisode ?? 0).toLocaleString('ko-KR');
  epStrong.textContent =
    stage.totalEpisodes === undefined || stage.totalEpisodes === null
      ? `${publishedCount}회차`
      : `${publishedCount} / ${Number(stage.totalEpisodes).toLocaleString('ko-KR')} 회차`;
  epSpan.append('공개 진행 ', epStrong);

  const partSpan = document.createElement('span');
  const partStrong = document.createElement('strong');
  partStrong.textContent = `${Number(stage.participantCount ?? 0).toLocaleString('ko-KR')}명`;
  partSpan.append(`누적 ${participantLabel} `, partStrong);

  return [epSpan, partSpan];
}

export function maskHandleClientQuery(rawQuery) {
  const cleaned = String(rawQuery ?? '')
    .trim()
    .replace(/^@+/, '')
    .trim();
  if (!cleaned || cleaned.includes('*')) {
    return null;
  }
  const chars = Array.from(cleaned);
  if (chars.length <= 2) {
    return `${chars[0]}***`.toLowerCase();
  }
  if (chars.length <= 4) {
    return `${chars[0]}***${chars.at(-1)}`.toLowerCase();
  }
  return `${chars.slice(0, 2).join('')}***${chars.slice(-2).join('')}`.toLowerCase();
}
