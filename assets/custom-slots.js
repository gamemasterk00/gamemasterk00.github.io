const SLOT_RENDERERS = new Map();

export function registerCustomSlotRenderer(type, renderer) {
  if (typeof type === 'string' && typeof renderer === 'function') {
    SLOT_RENDERERS.set(type, renderer);
  }
}

function renderStatusGridSlot(container, customSlot, stage) {
  const data = customSlot.data || {};
  const activeCount = Number(data.activeCount ?? 0);
  const totalCount = Math.max(1, Number(data.totalCount ?? 100));
  const unitLabel = String(data.unitLabel ?? '구역');
  const ratio = Math.max(0, Math.min(100, Math.round((activeCount / totalCount) * 100)));

  const header = document.createElement('div');
  header.className = 'slot-header';

  const titleEl = document.createElement('h2');
  titleEl.className = 'slot-title';
  titleEl.textContent = customSlot.title || `${unitLabel} 현황판`;

  const statEl = document.createElement('span');
  statEl.className = 'slot-stat';
  statEl.textContent = `${activeCount} / ${totalCount} ${unitLabel} (${ratio}%)`;

  header.append(titleEl, statEl);

  const barTrack = document.createElement('div');
  barTrack.className = 'slot-progress-track';
  const barFill = document.createElement('div');
  barFill.className = 'slot-progress-fill';
  barFill.style.width = `${ratio}%`;
  barTrack.append(barFill);

  const cellsWrap = document.createElement('div');
  cellsWrap.className = 'slot-mini-grid';
  const previewCellCount = Math.min(60, totalCount);
  const activeCells = Math.round((activeCount / totalCount) * previewCellCount);
  for (let i = 0; i < previewCellCount; i += 1) {
    const dot = document.createElement('span');
    dot.className = i < activeCells ? 'slot-cell is-active' : 'slot-cell';
    cellsWrap.append(dot);
  }

  container.replaceChildren(header, barTrack, cellsWrap);
}

registerCustomSlotRenderer('status-grid', renderStatusGridSlot);
registerCustomSlotRenderer('grid-indicator', renderStatusGridSlot);

export function mountCustomSlot(container, customSlot, stage) {
  if (!container) return;
  if (!customSlot || typeof customSlot !== 'object' || !customSlot.type) {
    container.replaceChildren();
    container.hidden = true;
    return;
  }

  const renderer = SLOT_RENDERERS.get(customSlot.type);
  if (renderer) {
    renderer(container, customSlot, stage);
    container.hidden = false;
    return;
  }

  const titleEl = document.createElement('h2');
  titleEl.className = 'slot-title';
  titleEl.textContent = customSlot.title || '현황판';

  const entriesList = document.createElement('div');
  entriesList.className = 'slot-kv-row';
  for (const [key, val] of Object.entries(customSlot.data || {})) {
    const chip = document.createElement('span');
    chip.className = 'slot-kv-chip';
    chip.textContent = `${key}: ${String(val)}`;
    entriesList.append(chip);
  }

  container.replaceChildren(titleEl, entriesList);
  container.hidden = false;
}
