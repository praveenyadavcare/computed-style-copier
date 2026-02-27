const STORAGE_KEY = 'computed_style_copier_last_style';

async function setCopiedStyle(copiedStyle) {
  await chrome.storage.local.set({ [STORAGE_KEY]: copiedStyle });
}

async function getCopiedStyle() {
  const result = await chrome.storage.local.get(STORAGE_KEY);
  return result[STORAGE_KEY] || null;
}

function createContextMenus() {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: 'copy-computed-styles',
      title: 'Copy computed styles',
      contexts: ['all']
    });
    chrome.contextMenus.create({
      id: 'apply-copied-styles',
      title: 'Apply copied styles',
      contexts: ['all']
    });
  });
}

chrome.runtime.onInstalled.addListener(() => {
  createContextMenus();
});

chrome.runtime.onStartup.addListener(() => {
  createContextMenus();
});

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (!tab || !tab.id) return;

  if (info.menuItemId === 'copy-computed-styles') {
    // Use elementIds when available so we operate directly on the clicked element
    if (info.targetElementId !== undefined) {
      await chrome.scripting.executeScript({
        target: { tabId: tab.id, elementIds: [info.targetElementId] },
        func: (el) => {
          const serializeComputedStyle = (style) => {
            const properties = {};
            for (let i = 0; i < style.length; i++) {
              const prop = style[i];
              if (prop.startsWith('-')) continue;
              properties[prop] = style.getPropertyValue(prop);
            }
            return properties;
          };
          const getElementMeta = (element) => ({
            tagName: element.tagName,
            className: element.className,
            url: location.href
          });
          const computed = window.getComputedStyle(el);
          return {
            properties: serializeComputedStyle(computed),
            meta: getElementMeta(el)
          };
        }
      }, async (results) => {
        if (chrome.runtime.lastError) {
          return;
        }
        if (!results || !results.length) return;
        const result = results[0].result;
        if (result && result.properties) {
          await setCopiedStyle(result);
        }
      });
    } else {
      // Fallback: delegate to selection mode via content script
      chrome.tabs.sendMessage(tab.id, { type: 'START_COPY_SELECTION' });
    }
  }

  if (info.menuItemId === 'apply-copied-styles') {
    const copiedStyle = await getCopiedStyle();
    if (!copiedStyle || !copiedStyle.properties) {
      return;
    }

    if (info.targetElementId !== undefined) {
      await chrome.scripting.executeScript({
        target: { tabId: tab.id, elementIds: [info.targetElementId] },
        args: [copiedStyle],
        func: (el, styleObj) => {
          const props = styleObj.properties || {};
          Object.keys(props).forEach((key) => {
            try {
              el.style.setProperty(key, props[key]);
            } catch (err) {
              // ignore invalid properties
            }
          });
        }
      });
    } else {
      // Fallback to selection mode on the page
      chrome.tabs.sendMessage(tab.id, { type: 'START_APPLY_SELECTION' });
    }
  }
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || !message.type) return;

  if (message.type === 'COPIED_COMPUTED_STYLE') {
    setCopiedStyle(message.payload).then(() => {
      sendResponse({ ok: true });
    });
    return true;
  }

  if (message.type === 'APPLY_STORED_STYLE_TO_ELEMENT') {
    getCopiedStyle().then((copiedStyle) => {
      sendResponse({ copiedStyle });
    });
    return true;
  }

  if (message.type === 'GET_COPIED_STYLE_STATUS') {
    getCopiedStyle().then((copiedStyle) => {
      if (copiedStyle && copiedStyle.properties) {
        sendResponse({
          hasStyle: true,
          meta: copiedStyle.meta || null,
          properties: copiedStyle.properties
        });
      } else {
        sendResponse({
          hasStyle: false,
          meta: null,
          properties: null
        });
      }
    });
    return true;
  }

  return undefined;
});

