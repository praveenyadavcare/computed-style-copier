function queryActiveTab(callback) {
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    if (tabs && tabs.length > 0) {
      callback(tabs[0]);
    } else {
      callback(null);
    }
  });
}

function updateStatusUI(status) {
  const statusText = document.getElementById('statusText');
  const statusMeta = document.getElementById('statusMeta');
  const applyButton = document.getElementById('applyButton');
  const jsonSection = document.getElementById('jsonSection');
  const jsonPreview = document.getElementById('jsonPreview');

  if (!status || !status.hasStyle) {
    statusText.textContent = 'No style copied yet.';
    statusMeta.textContent = '';
    applyButton.disabled = true;
    if (jsonSection) {
      jsonSection.style.display = 'none';
    }
    return;
  }

  applyButton.disabled = false;
  const meta = status.meta || {};
  const origin = meta.url ? new URL(meta.url).hostname : 'unknown site';
  const tag = meta.tagName || 'ELEMENT';
  const cls = meta.className ? `.${meta.className.toString().trim().split(/\s+/)[0]}` : '';

  statusText.textContent = 'Style ready to apply.';
  statusMeta.textContent = `Copied from ${tag}${cls} on ${origin}`;

  if (jsonSection && jsonPreview) {
    jsonSection.style.display = 'flex';
    try {
      const properties = status.properties || {};
      jsonPreview.textContent = JSON.stringify(properties, null, 2);
    } catch {
      jsonPreview.textContent = '// Unable to format properties as JSON';
    }
  }
}

function refreshStatus() {
  chrome.runtime.sendMessage({ type: 'GET_COPIED_STYLE_STATUS' }, (resp) => {
    if (chrome.runtime.lastError) {
      return;
    }
    updateStatusUI(resp);
  });
}

document.addEventListener('DOMContentLoaded', () => {
  const copyButton = document.getElementById('copyButton');
  const applyButton = document.getElementById('applyButton');
  const copyJsonButton = document.getElementById('copyJsonButton');
  const jsonPreview = document.getElementById('jsonPreview');

  copyButton.addEventListener('click', () => {
    queryActiveTab((tab) => {
      if (!tab || !tab.id) return;
      chrome.tabs.sendMessage(tab.id, { type: 'START_COPY_SELECTION' });
      window.close();
    });
  });

  applyButton.addEventListener('click', () => {
    queryActiveTab((tab) => {
      if (!tab || !tab.id) return;
      // background.js will validate that a style exists
      chrome.tabs.sendMessage(tab.id, { type: 'START_APPLY_SELECTION' });
      window.close();
    });
  });

  if (copyJsonButton && jsonPreview) {
    copyJsonButton.addEventListener('click', () => {
      const text = jsonPreview.textContent || '';
      if (!text.trim()) return;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).catch(() => {});
      }
    });
  }

  refreshStatus();
});

