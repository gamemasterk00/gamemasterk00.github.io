import {
  STATUS_LABELS,
  buildStageQuickStatNodes,
  formatStageCode,
} from './archive-common.js';

const STAGES_INDEX_SCHEMA_VERSION = 1;
const STAGES_INDEX_CAPABILITIES = Object.freeze(['stage-summary-v1']);

function assertStagesIndexEnvelope(indexData) {
  if (!indexData || typeof indexData !== 'object') {
    throw new Error('stages.json must be an object');
  }
  if (indexData.schemaVersion !== STAGES_INDEX_SCHEMA_VERSION) {
    throw new Error(
      `Unsupported stages.json schemaVersion "${String(indexData.schemaVersion)}" ` +
        `(expected ${STAGES_INDEX_SCHEMA_VERSION})`,
    );
  }
  const capabilities = new Set(
    Array.isArray(indexData.capabilities) ? indexData.capabilities : [],
  );
  for (const required of STAGES_INDEX_CAPABILITIES) {
    if (!capabilities.has(required)) {
      throw new Error(`stages.json is missing capability "${required}"`);
    }
  }
  if (!Array.isArray(indexData.stages)) {
    throw new Error('stages.json.stages must be an array');
  }
}

function createStageCard(stage) {
  const link = document.createElement('a');
  link.className = 'stage-card';
  link.href = `./${encodeURIComponent(stage.slug)}/`;
  link.dataset.stageCard = stage.slug;
  if (stage.theme?.accentColor) {
    link.style.setProperty('--card-accent', stage.theme.accentColor);
  }

  const top = document.createElement('div');
  top.className = 'stage-card-top';

  const codeEl = document.createElement('span');
  codeEl.className = 'stage-number';
  codeEl.textContent = formatStageCode(stage.stageNumber);

  const chipEl = document.createElement('span');
  chipEl.className = 'status-chip';
  chipEl.dataset.status = stage.status;
  chipEl.textContent = STATUS_LABELS[stage.status] ?? stage.status;

  top.append(codeEl, chipEl);

  const titleEl = document.createElement('h3');
  titleEl.className = 'stage-card-title';
  titleEl.textContent = stage.title;

  const subEl = document.createElement('p');
  subEl.className = 'stage-card-subtitle';
  subEl.textContent = stage.subtitle || '공식 참여 및 집계 기록 보드';

  const metaRow = document.createElement('div');
  metaRow.className = 'stage-meta-row';
  metaRow.append(...buildStageQuickStatNodes(stage));
  link.append(top, titleEl, subEl, metaRow);

  if (stage.status === 'completed') {
    const winnerRow = document.createElement('div');
    winnerRow.className = 'winner-banner';

    const labelSpan = document.createElement('span');
    labelSpan.textContent = stage.winner?.dedicationLabel
      ? `최종 우승자 · ${stage.winner.dedicationLabel}`
      : '최종 우승자';

    const handleSpan = document.createElement('span');
    handleSpan.className = 'winner-handle';
    handleSpan.textContent = stage.winner
      ? stage.winner.displayHandle
      : '검증 후 등재 예정';

    winnerRow.append(labelSpan, handleSpan);
    link.append(winnerRow);
  }

  return link;
}

async function initPortalHub() {
  const root = document.getElementById('portal-app');
  const channelLink = document.querySelector('[data-gm-channel-link]');
  const activeSection = document.getElementById('active-stages-section');
  const activeContainer = document.querySelector('[data-active-stages]');
  const completedSection = document.getElementById('completed-stages-section');
  const completedContainer = document.querySelector('[data-completed-stages]');
  const emptyState = document.querySelector('[data-empty-state]');

  const res = await fetch('./data/stages.json', { cache: 'no-store' });
  if (!res.ok) {
    throw new Error(`Failed to load stages.json (${res.status})`);
  }
  const indexData = await res.json();
  assertStagesIndexEnvelope(indexData);

  if (channelLink && indexData.instagramUrl) {
    channelLink.href = indexData.instagramUrl;
    channelLink.textContent = `Instagram ${indexData.channelHandle || '@gm_k.00'}`;
  }

  const stages = indexData.stages;
  if (stages.length === 0) {
    emptyState.hidden = false;
    activeSection.hidden = true;
    completedSection.hidden = true;
    root.dataset.portalReady = 'true';
    return;
  }

  emptyState.hidden = true;

  const activeStages = stages.filter(
    (s) => s.status === 'live' || s.status === 'upcoming',
  );
  const completedStages = stages.filter((s) => s.status === 'completed');

  activeContainer.replaceChildren(...activeStages.map(createStageCard));
  activeSection.hidden = activeStages.length === 0;

  completedContainer.replaceChildren(...completedStages.map(createStageCard));
  completedSection.hidden = completedStages.length === 0;

  root.dataset.portalReady = 'true';
}

initPortalHub().catch((err) => {
  console.error(err);
  const emptyState = document.querySelector('[data-empty-state]');
  if (emptyState) {
    emptyState.hidden = false;
  }
});
