# Computed Style Copier (Chrome Extension)

Copy the computed styles of any element on a page and apply them to elements on any other site.

## Installation (unpacked)

1. Run Chrome and open `chrome://extensions/`.
2. Enable **Developer mode** (top-right toggle).
3. Click **Load unpacked**.
4. Select the `comp-picker` folder (this directory).

The extension should now appear in your toolbar. Pin it for quick access.

## Usage

### Copy styles via popup

1. Open the extension popup from the toolbar.
2. Click **“Copy styles (pick element)”**.
3. Move your mouse over the page — the currently hovered element will be highlighted.
4. Click the element you want to copy styles from.
5. The extension stores the element’s computed styles and updates the popup status.

### Apply styles via popup

1. Navigate to any page where you want to reuse the styles.
2. Open the popup.
3. Click **“Apply styles (pick element)”**.
4. Hover to highlight and click the target element.
5. The stored styles are applied as inline styles to the clicked element.

### Copy/apply via context menu

You can also use right-click context menus:

- Right-click any element and choose **“Copy computed styles”** to store its styles.
- Right-click another element (even on a different site) and choose **“Apply copied styles”** to apply the stored styles.

If the browser cannot access the specific right-clicked element, the extension falls back to the on-page selection mode.

## Notes and limitations

- Styles are applied as **inline styles** on the target element.
- Some layout-related properties (like positioning) may visually break complex layouts; if that happens, simply reload the page.
- Copied styles are persisted in `chrome.storage.local` and survive page reloads, but not necessarily full browser resets depending on your Chrome profile settings.

