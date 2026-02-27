const overlayId = '__computed_style_copier_overlay__';
let currentTarget = null;
let selectionMode = null; // 'copy' | 'apply' | null

function createOverlay() {
  let overlay = document.getElementById(overlayId);
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = overlayId;
    overlay.style.position = 'fixed';
    overlay.style.pointerEvents = 'none';
    overlay.style.zIndex = '2147483647';
    overlay.style.border = '2px solid #4f46e5';
    overlay.style.backgroundColor = 'rgba(79, 70, 229, 0.12)';
    overlay.style.borderRadius = '4px';
    overlay.style.transition = 'all 50ms ease-out';
    document.documentElement.appendChild(overlay);
  }
  return overlay;
}

function removeOverlay() {
  const overlay = document.getElementById(overlayId);
  if (overlay && overlay.parentNode) {
    overlay.parentNode.removeChild(overlay);
  }
}

function updateOverlay(target) {
  if (!target) return;
  const rect = target.getBoundingClientRect();
  const overlay = createOverlay();
  overlay.style.left = `${rect.left + window.scrollX}px`;
  overlay.style.top = `${rect.top + window.scrollY}px`;
  overlay.style.width = `${rect.width}px`;
  overlay.style.height = `${rect.height}px`;
}

function handleMouseMove(e) {
  if (!selectionMode) return;
  const target = e.target;
  if (!(target instanceof Element)) return;
  currentTarget = target;
  updateOverlay(target);
}

function serializeComputedStyle(style) {
  const properties = {};
  for (let i = 0; i < style.length; i++) {
    const prop = style[i];
    // Basic filtering: skip vendor-prefixed properties for now
    if (prop.startsWith('-')) continue;
    properties[prop] = style.getPropertyValue(prop);
  }
  return properties;
}

function getElementMeta(el) {
  return {
    tagName: el.tagName,
    className: el.className,
    url: location.href
  };
}

function finishSelection() {
  selectionMode = null;
  currentTarget = null;
  window.removeEventListener('mousemove', handleMouseMove, true);
  window.removeEventListener('click', handleClick, true);
  window.removeEventListener('keydown', handleKeyDown, true);
  removeOverlay();
}

function handleClick(e) {
  if (!selectionMode) return;
  e.preventDefault();
  e.stopPropagation();

  const target = currentTarget || e.target;
  if (!(target instanceof Element)) {
    finishSelection();
    return;
  }

  const meta = getElementMeta(target);

  if (selectionMode === 'copy') {
    const computed = window.getComputedStyle(target);
    const properties = serializeComputedStyle(computed);
    chrome.runtime.sendMessage({
      type: 'COPIED_COMPUTED_STYLE',
      payload: {
        properties,
        meta
      }
    });
  } else if (selectionMode === 'apply') {
    chrome.runtime.sendMessage({
      type: 'APPLY_STORED_STYLE_TO_ELEMENT',
      payload: {
        meta
      }
    }, (response) => {
      const copied = response && response.copiedStyle;
      if (!copied || !copied.properties) {
        return;
      }
      const props = copied.properties;
      Object.keys(props).forEach((key) => {
        try {
          target.style.setProperty(key, props[key]);
        } catch (err) {
          // ignore invalid properties
        }
      });
    });
  }

  finishSelection();
}

function handleKeyDown(e) {
  if (e.key === 'Escape') {
    finishSelection();
  }
}

function startSelection(mode) {
  if (selectionMode) {
    finishSelection();
  }
  selectionMode = mode;
  window.addEventListener('mousemove', handleMouseMove, true);
  window.addEventListener('click', handleClick, true);
  window.addEventListener('keydown', handleKeyDown, true);
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message && message.type === 'START_COPY_SELECTION') {
    startSelection('copy');
    sendResponse({ ok: true });
    return true;
  }
  if (message && message.type === 'START_APPLY_SELECTION') {
    startSelection('apply');
    sendResponse({ ok: true });
    return true;
  }
  return false;
});

