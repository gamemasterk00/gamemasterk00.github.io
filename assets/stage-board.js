import {
  STATUS_LABELS,
  buildStageQuickStatNodes,
  formatStageCode,
  maskHandleClientQuery,
} from './archive-common.js';
import { mountCustomSlot } from './custom-slots.js';

const PAGE_SCHEMA_VERSION = 1;
const LEADERBOARD_PARTICIPANT_LABEL = '참여자';
const REQUIRED_CAPABILITIES = Object.freeze([
  'episode-metrics',
  'roster',
  'leaderboard-columns',
  'finale-respect-video',
  'custom-slot',
]);

function assertPageEnvelope(publicData) {
  if (!publicData || typeof publicData !== 'object') {
    throw new Error('public.json must be an object');
  }
  if (publicData.schemaVersion !== PAGE_SCHEMA_VERSION) {
    throw new Error(
      `Unsupported public.json schemaVersion "${String(publicData.schemaVersion)}" ` +
        `(expected ${PAGE_SCHEMA_VERSION})`,
    );
  }
  const capabilities = new Set(
    Array.isArray(publicData.capabilities) ? publicData.capabilities : [],
  );
  for (const required of REQUIRED_CAPABILITIES) {
    if (!capabilities.has(required)) {
      throw new Error(`public.json is missing capability "${required}"`);
    }
  }
  if (!publicData.stage || typeof publicData.stage !== 'object') {
    throw new Error('public.json.stage must be an object');
  }
  if (!Array.isArray(publicData.episodes)) {
    throw new Error('public.json.episodes must be an array');
  }
}

function setSectionHidden(selector, hidden) {
  const section = document.querySelector(selector);
  if (section) {
    section.hidden = hidden;
  }
}

function applyThemeTokens(stage) {
  const rootStyle = document.documentElement.style;
  const theme = stage?.theme ?? {};
  if (theme.accentColor) {
    rootStyle.setProperty('--stage-accent', theme.accentColor);
  }
  if (theme.accentSoft) {
    rootStyle.setProperty('--stage-accent-soft', theme.accentSoft);
  }
  if (theme.bgTone) {
    rootStyle.setProperty('--stage-bg-tone', theme.bgTone);
  }
}

function renderStageHeader(stage) {
  const labels = stage.theme?.labels ?? {};

  document.title = stage.title;
  document.querySelector('[data-stage-badge]').textContent =
    stage.theme?.badgeLabel || formatStageCode(stage.stageNumber);
  document.querySelector('[data-stage-status]').textContent =
    STATUS_LABELS[stage.status] ?? stage.status;
  document.querySelector('[data-stage-title]').textContent = stage.title;
  document.querySelector('[data-stage-subtitle]').textContent =
    stage.subtitle || '공식 공개 회차 및 참여 집계 기록 보드';

  document
    .querySelector('[data-stage-quick-stats]')
    .replaceChildren(...buildStageQuickStatNodes(stage));

  const episodesHeading = document.querySelector('[data-episodes-heading]');
  if (episodesHeading && labels.episodesTitle) {
    episodesHeading.textContent = labels.episodesTitle;
  }
  const scoreboardHeading = document.querySelector('[data-scoreboard-heading]');
  if (scoreboardHeading && labels.scoreboardTitle) {
    scoreboardHeading.textContent = labels.scoreboardTitle;
  }
  const leaderboardHeading = document.querySelector('[data-leaderboard-heading]');
  if (leaderboardHeading && labels.leaderboardTitle) {
    leaderboardHeading.textContent = labels.leaderboardTitle;
  }
  const finaleHeading = document.querySelector('[data-finale-heading]');
  if (finaleHeading && labels.finaleTitle) {
    finaleHeading.textContent = labels.finaleTitle;
  }
}

function formatCellValue(value) {
  if (value === null || value === undefined) {
    return '-';
  }
  if (typeof value === 'number') {
    return value.toLocaleString('ko-KR');
  }
  if (typeof value === 'boolean') {
    return value ? '예' : '아니오';
  }
  return String(value);
}

function renderEpisodesBoard(episodes = []) {
  const listEl = document.querySelector('[data-episodes-list]');
  if (!Array.isArray(episodes) || episodes.length === 0) {
    listEl.replaceChildren();
    setSectionHidden('[data-episodes-section]', true);
    return;
  }
  setSectionHidden('[data-episodes-section]', false);

  const items = episodes.map((ep) => {
    const row = document.createElement('div');
    row.className = 'panel-card episode-row';
    row.dataset.episodeItem = String(ep.episodeNumber);

    const info = document.createElement('div');
    info.className = 'episode-info';

    const label = document.createElement('span');
    label.className = 'episode-label';
    label.textContent = ep.label || `${ep.episodeNumber}회차`;
    info.append(label);

    if (Array.isArray(ep.metrics) && ep.metrics.length > 0) {
      const metricsWrap = document.createElement('div');
      metricsWrap.className = 'episode-metrics';
      for (const m of ep.metrics) {
        const span = document.createElement('span');
        span.textContent = `${m.label}: ${formatCellValue(m.value)}`;
        metricsWrap.append(span);
      }
      info.append(metricsWrap);
    }

    row.append(info);

    if (ep.instagramUrl) {
      const link = document.createElement('a');
      link.className = 'reel-action-btn';
      link.href = ep.instagramUrl;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = '릴스 보기 ↗';
      row.append(link);
    }

    return row;
  });

  listEl.replaceChildren(...items);
}

function renderScoreboard(scoreboard = { cards: [], rows: [] }) {
  const section = document.querySelector('[data-scoreboard-section]');
  if (!section) {
    return;
  }

  const cardsEl = document.querySelector('[data-scoreboard-cards]');
  const rowsWrap = document.querySelector('[data-scoreboard-rows-wrap]');
  const rowsBody = document.querySelector('[data-scoreboard-rows]');

  const cards = Array.isArray(scoreboard.cards) ? scoreboard.cards : [];
  const rows = Array.isArray(scoreboard.rows) ? scoreboard.rows : [];

  if (cards.length === 0 && rows.length === 0) {
    cardsEl.replaceChildren();
    rowsBody.replaceChildren();
    rowsWrap.hidden = true;
    setSectionHidden('[data-scoreboard-section]', true);
    return;
  }
  setSectionHidden('[data-scoreboard-section]', false);

  cardsEl.replaceChildren(
    ...cards.map((card) => {
      const box = document.createElement('div');
      box.className = 'panel-card metric-card';
      const labelEl = document.createElement('span');
      labelEl.className = 'metric-label';
      labelEl.textContent = card.label;
      const valEl = document.createElement('strong');
      valEl.className = 'metric-value';
      const formatted = formatCellValue(card.value);
      valEl.textContent = card.unit ? `${formatted}${card.unit}` : formatted;
      box.append(labelEl, valEl);
      return box;
    }),
  );

  if (rows.length > 0) {
    rowsBody.replaceChildren(
      ...rows.map((r) => {
        const tr = document.createElement('tr');
        const tdMetric = document.createElement('td');
        tdMetric.textContent = r.episodeNumber
          ? `${r.episodeNumber}회차 · ${r.metric}`
          : r.metric;
        const tdVal = document.createElement('td');
        tdVal.textContent = formatCellValue(r.value);
        tr.append(tdMetric, tdVal);
        return tr;
      }),
    );
    rowsWrap.hidden = false;
  } else {
    rowsBody.replaceChildren();
    rowsWrap.hidden = true;
  }
}

function clearLeaderboardHeaders() {
  const headerRow = document.querySelector('[data-leaderboard-header]');
  if (!headerRow) return;
  for (const header of headerRow.querySelectorAll('[data-column-header]')) {
    header.remove();
  }
}

function renderLeaderboardHeaders(columns) {
  const headerRow = document.querySelector('[data-leaderboard-header]');
  clearLeaderboardHeaders();
  for (const column of columns) {
    const th = document.createElement('th');
    th.dataset.columnHeader = column.key;
    th.textContent = column.label;
    if (column.emphasis === true) {
      th.classList.add('is-emphasis');
    }
    headerRow.append(th);
  }
}

function clearRosterHeaders() {
  const headerRow = document.querySelector('[data-roster-header]');
  if (!headerRow) return;
  for (const header of headerRow.querySelectorAll('[data-roster-column-header]')) {
    header.remove();
  }
}

function renderRosterHeaders(columns) {
  const headerRow = document.querySelector('[data-roster-header]');
  clearRosterHeaders();
  for (const column of columns) {
    const th = document.createElement('th');
    th.dataset.rosterColumnHeader = column.key;
    th.textContent = column.label;
    headerRow.append(th);
  }
}

function setupRoster(roster) {
  const section = document.querySelector('[data-roster-section]');
  if (!section) {
    return;
  }

  const tbody = document.querySelector('[data-roster-body]');
  const emptyNotice = document.querySelector('[data-roster-empty]');
  const countCaption = document.querySelector('[data-roster-count]');
  const searchInput = document.querySelector('[data-roster-search]');
  const moreButton = document.querySelector('[data-roster-more]');
  const heading = document.querySelector('[data-roster-heading]');

  if (roster === null || roster === undefined) {
    setSectionHidden('[data-roster-section]', true);
    tbody.replaceChildren();
    clearRosterHeaders();
    emptyNotice.hidden = true;
    moreButton.hidden = true;
    return;
  }

  const columns = Array.isArray(roster.columns) ? roster.columns : [];
  const allEntries = Array.isArray(roster.entries) ? roster.entries : [];
  if (columns.length === 0) {
    throw new Error('public.json.roster.columns must not be empty');
  }
  const handleColumns = columns.filter((column) => column.key === 'handle');
  if (handleColumns.length !== 1) {
    throw new Error(
      'public.json.roster.columns must declare exactly one handle column',
    );
  }
  const pageSize = Math.max(1, Number(roster.pageSize) || 25);

  setSectionHidden('[data-roster-section]', false);
  heading.textContent = roster.title || '';
  searchInput.placeholder = roster.searchPlaceholder || '';
  searchInput.setAttribute(
    'aria-label',
    roster.searchPlaceholder || '명부 검색',
  );
  renderRosterHeaders(columns);

  const totalEntries = Number(roster.totalEntries ?? allEntries.length);
  countCaption.textContent = `전체 ${totalEntries.toLocaleString('ko-KR')}명`;

  let currentPage = 1;
  let visibleEntries = allEntries;

  const renderRows = () => {
    const pageEntries = visibleEntries.slice(0, currentPage * pageSize);
    tbody.replaceChildren(
      ...pageEntries.map((entry) => {
        const tr = document.createElement('tr');
        tr.dataset.rosterRow = entry.displayHandle ?? entry.maskedHandle ?? '';
        for (const column of columns) {
          const td = document.createElement('td');
          td.dataset.columnValue = column.key;
          if (column.key === 'handle') {
            td.classList.add('handle-cell');
            td.textContent = entry.displayHandle ?? entry.maskedHandle ?? '-';
          } else {
            td.textContent = formatCellValue(entry.values?.[column.key]);
          }
          tr.append(td);
        }
        return tr;
      }),
    );
    emptyNotice.hidden = visibleEntries.length > 0;
    moreButton.hidden = pageEntries.length >= visibleEntries.length;
  };

  const applySearch = (queryText) => {
    const normalizedQuery = String(queryText ?? '')
      .trim()
      .toLowerCase()
      .replace(/^@+/, '');
    const clientMaskedQuery = maskHandleClientQuery(queryText);
    currentPage = 1;
    visibleEntries = !normalizedQuery
      ? allEntries
      : allEntries.filter((entry) => {
          const handleTarget = String(entry.displayHandle || entry.maskedHandle || '')
            .toLowerCase()
            .replace(/^@+/, '');
          if (
            handleTarget.includes(normalizedQuery) ||
            (clientMaskedQuery && handleTarget === clientMaskedQuery)
          ) {
            return true;
          }
          return columns.some((column) => {
            if (column.key === 'handle') return false;
            return formatCellValue(entry.values?.[column.key])
              .toLowerCase()
              .includes(normalizedQuery);
          });
        });
    renderRows();
  };

  searchInput.addEventListener('input', (event) => {
    applySearch(event.target.value);
  });
  moreButton.addEventListener('click', () => {
    currentPage += 1;
    renderRows();
  });

  applySearch('');
}

function setupLeaderboard(leaderboard) {
  const section = document.querySelector('[data-leaderboard-section]');
  if (!section) {
    return;
  }

  const tbody = document.querySelector('[data-leaderboard-body]');
  const emptyNotice = document.querySelector('[data-leaderboard-empty]');
  const countCaption = document.querySelector('[data-leaderboard-count]');
  const searchInput = document.querySelector('[data-leaderboard-search]');
  const participantHeader = document.querySelector('[data-participant-label]');

  if (leaderboard === null || leaderboard === undefined) {
    setSectionHidden('[data-leaderboard-section]', true);
    tbody.replaceChildren();
    clearLeaderboardHeaders();
    emptyNotice.hidden = true;
    return;
  }

  const columns = Array.isArray(leaderboard.columns) ? leaderboard.columns : [];
  const allEntries = Array.isArray(leaderboard.entries) ? leaderboard.entries : [];
  const topEntries = Array.isArray(leaderboard.topEntries)
    ? leaderboard.topEntries
    : allEntries;

  if (columns.length === 0) {
    throw new Error('public.json.leaderboard.columns must not be empty');
  }
  const columnKeys = new Set(columns.map((column) => column.key));
  if (!columnKeys.has(leaderboard.rankBy)) {
    throw new Error(
      `public.json.leaderboard.rankBy "${String(leaderboard.rankBy)}" ` +
        'must name a declared column',
    );
  }

  setSectionHidden('[data-leaderboard-section]', false);
  renderLeaderboardHeaders(columns);
  if (section) {
    section.dataset.leaderboardRankBy = String(leaderboard.rankBy);
  }
  if (participantHeader) {
    participantHeader.textContent = LEADERBOARD_PARTICIPANT_LABEL;
  }

  const totalParticipants = Number(
    leaderboard.totalParticipants ?? allEntries.length,
  );
  countCaption.textContent =
    `전체 ${totalParticipants.toLocaleString('ko-KR')}명 (${LEADERBOARD_PARTICIPANT_LABEL})`;

  const renderRows = (queryText = '') => {
    const normalizedQuery = queryText.trim().toLowerCase().replace(/^@+/, '');
    const clientMaskedQuery = maskHandleClientQuery(queryText);

    const visibleEntries = !normalizedQuery
      ? topEntries
      : allEntries.filter((entry) => {
          const displayTarget = String(entry.displayHandle || '')
            .toLowerCase()
            .replace(/^@+/, '');
          const maskedTarget = String(entry.maskedHandle || '')
            .toLowerCase()
            .replace(/^@+/, '');
          if (
            displayTarget.includes(normalizedQuery) ||
            maskedTarget.includes(normalizedQuery)
          ) {
            return true;
          }
          if (clientMaskedQuery && maskedTarget === clientMaskedQuery) {
            return true;
          }
          return false;
        });

    tbody.replaceChildren(
      ...visibleEntries.map((entry) => {
        const tr = document.createElement('tr');
        tr.dataset.leaderboardRow = String(entry.rank);

        const rankTd = document.createElement('td');
        rankTd.textContent = `#${entry.rank}`;

        const handleTd = document.createElement('td');
        handleTd.className = 'handle-cell';
        handleTd.textContent = entry.displayHandle ?? entry.maskedHandle ?? '-';

        tr.append(rankTd, handleTd);

        for (const column of columns) {
          const td = document.createElement('td');
          td.dataset.columnValue = column.key;
          td.textContent = formatCellValue(entry.values?.[column.key]);
          if (column.emphasis === true) {
            td.classList.add('is-emphasis');
          }
          tr.append(td);
        }

        return tr;
      }),
    );

    emptyNotice.hidden = visibleEntries.length > 0;
  };

  renderRows('');
  searchInput.addEventListener('input', (event) => {
    renderRows(event.target.value);
  });
}

function renderFinaleBoard(finale = { published: false }, stage = {}) {
  const section = document.querySelector('[data-finale-section]');
  if (!section) {
    return;
  }

  // 최종 우승자/헌정 영상은 완결된 작품에서만 DOM에 남긴다.
  if (stage?.status !== 'completed') {
    section.remove();
    return;
  }
  section.hidden = false;

  const pendingCard = document.querySelector('[data-finale-pending]');
  const publishedCard = document.querySelector('[data-finale-published]');
  const videoWrap = document.querySelector('[data-respect-video-wrap]');
  const journeyList = document.querySelector('[data-finale-journey]');
  const actionsWrap = document.querySelector('[data-finale-actions]');
  const instaLink = document.querySelector('[data-finale-instagram-link]');

  if (!finale || finale.published !== true || !finale.winner) {
    pendingCard.hidden = false;
    publishedCard.hidden = true;
    videoWrap.replaceChildren();
    videoWrap.hidden = true;
    return;
  }

  pendingCard.hidden = true;
  publishedCard.hidden = false;

  document.querySelector('[data-finale-winner-handle]').textContent =
    finale.winner.displayHandle;
  document.querySelector('[data-finale-dedication]').textContent =
    finale.winner.dedicationLabel || '최종 우승자 영구 헌정 기록';

  const journeyItems = Array.isArray(finale.journey) ? finale.journey : [];
  if (journeyItems.length > 0) {
    journeyList.replaceChildren(
      ...journeyItems.map((step) => {
        const li = document.createElement('li');
        li.textContent = typeof step === 'string' ? step : step.summary;
        return li;
      }),
    );
    journeyList.hidden = false;
  } else {
    journeyList.hidden = true;
  }

  if (finale.respectVideoUrl) {
    const video = document.createElement('video');
    video.className = 'respect-video-player';
    video.controls = true;
    video.playsInline = true;
    video.preload = 'metadata';
    video.src = finale.respectVideoUrl;
    video.dataset.respectVideo = 'true';
    videoWrap.replaceChildren(video);
    videoWrap.hidden = false;
  } else {
    videoWrap.replaceChildren();
    videoWrap.hidden = true;
  }

  if (finale.instagramUrl) {
    instaLink.href = finale.instagramUrl;
    actionsWrap.hidden = false;
  } else {
    actionsWrap.hidden = true;
  }
}

async function initStageBoard() {
  const appEl = document.getElementById('stage-app');
  const res = await fetch('./data/public.json', { cache: 'no-store' });
  if (!res.ok) {
    throw new Error(`Failed to load stage public.json (${res.status})`);
  }
  const publicData = await res.json();
  assertPageEnvelope(publicData);

  applyThemeTokens(publicData.stage);
  renderStageHeader(publicData.stage);
  mountCustomSlot(
    document.querySelector('[data-custom-slot]'),
    publicData.customSlot,
    publicData.stage,
  );
  renderEpisodesBoard(publicData.episodes);
  renderScoreboard(publicData.scoreboard);
  setupRoster(publicData.roster);
  setupLeaderboard(publicData.leaderboard);
  renderFinaleBoard(publicData.finale, publicData.stage);

  appEl.dataset.stageReady = 'true';
}

initStageBoard().catch((err) => {
  console.error(err);
  const appEl = document.getElementById('stage-app');
  if (appEl) {
    appEl.dataset.stageError = 'true';
  }
});
