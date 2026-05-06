const STYLE_ID = 'web-color-changer-styles';
const THEME_ATTR = 'data-web-color-changer-theme';

/**
 * 只改背景色：覆盖「真正铺底」的节点（应用壳、整页 header、必应结果容器等），
 * 不做子树 inherit / 全站 div 扫描。
 */
const THEME_CANVAS_SELECTORS = [
  '#root',
  '#app',
  '#__next',
  '#__nuxt',
  '#svelte',
  '[data-reactroot]',
  'app-root',
  'main',
  'header[role="banner"]',
  'footer[role="contentinfo"]',
  /* 简道云等：body 即 #root，整页底在首子节点或 *-bg-page-wrapper */
  'body#root > :first-child',
  '[class*="bg-page-wrapper"]',
  /* 必应 SERP：顶栏 #b_header 已由 header[role=banner] 覆盖；主栏为 #b_content */
  '#b_content',
  '#b_footer'
].join(', ');

let currentTheme = 'original';

const themes = {
  light: {
    backgroundColor: '#ffffff',
    surfaceColor: '#ffffff',
    textColor: '#222222',
    mutedTextColor: '#666666',
    linkColor: '#0066cc',
    borderColor: '#d8dee6',
    colorScheme: 'light'
  },
  dark: {
    backgroundColor: '#1a1a1a',
    surfaceColor: '#242424',
    textColor: '#e6e6e6',
    mutedTextColor: '#b8b8b8',
    linkColor: '#78b7ff',
    borderColor: '#555555',
    colorScheme: 'dark'
  },
  custom: {
    backgroundColor: '#f5f5dc',
    surfaceColor: '#fffbe6',
    textColor: '#2c2c2c',
    mutedTextColor: '#5f634f',
    linkColor: '#7a4a10',
    borderColor: '#d8d6a8',
    colorScheme: 'light'
  }
};

function getStyleElement() {
  let style = document.getElementById(STYLE_ID);

  if (!style) {
    style = document.createElement('style');
    style.id = STYLE_ID;
    document.documentElement.appendChild(style);
  }

  return style;
}

function buildThemeCSS(theme) {
  return `
    html[${THEME_ATTR}] {
      background-color: ${theme.backgroundColor} !important;
      color: ${theme.textColor} !important;
      color-scheme: ${theme.colorScheme};
      min-height: 100%;
    }

    html[${THEME_ATTR}] body {
      background-color: ${theme.backgroundColor} !important;
      color: ${theme.textColor} !important;
      min-height: 100%;
    }

    /* 框架根容器 / 站点顶栏 / 主内容区常自带不透明背景，仅改 html/body 会“字变了底没变” */
    html[${THEME_ATTR}] :where(${THEME_CANVAS_SELECTORS}) {
      background-color: ${theme.backgroundColor} !important;
    }

    html[${THEME_ATTR}] :where(
      p, span, label, legend, li, dt, dd,
      h1, h2, h3, h4, h5, h6,
      td, th, blockquote, pre, code,
      strong, em, small, b, i
    ) {
      color: ${theme.textColor} !important;
    }

    html[${THEME_ATTR}] :where(a):not([role="button"]):not([class*="btn"]):not([class*="button"]) {
      color: ${theme.linkColor} !important;
    }

    html[${THEME_ATTR}] :where(input, textarea, select) {
      background-color: ${theme.surfaceColor} !important;
      color: ${theme.textColor} !important;
      border-color: ${theme.borderColor} !important;
      caret-color: ${theme.textColor} !important;
    }

    html[${THEME_ATTR}] :where(input::placeholder, textarea::placeholder) {
      color: ${theme.mutedTextColor} !important;
      opacity: 1 !important;
    }

    html[${THEME_ATTR}] :where(button, input[type="button"], input[type="submit"], input[type="reset"], [role="button"]) {
      color: ${theme.textColor} !important;
      border-color: ${theme.borderColor} !important;
    }

    html[${THEME_ATTR}] :where(table, th, td, hr, fieldset) {
      border-color: ${theme.borderColor} !important;
    }

    html[${THEME_ATTR}] ::selection {
      background-color: ${theme.linkColor}33 !important;
      color: ${theme.textColor} !important;
    }
  `;
}

function applyTheme(themeName) {
  const theme = themes[themeName];

  if (!theme) {
    return false;
  }

  const style = getStyleElement();
  style.textContent = buildThemeCSS(theme);
  document.documentElement.setAttribute(THEME_ATTR, themeName);
  currentTheme = themeName;

  chrome.storage.local.set({ currentTheme: themeName });
  return true;
}

function resetTheme() {
  document.getElementById(STYLE_ID)?.remove();
  document.documentElement.removeAttribute(THEME_ATTR);
  currentTheme = 'original';
  chrome.storage.local.remove(['currentTheme']);
}

function getThemeName(themeName) {
  const names = {
    light: '浅色模式',
    dark: '深色模式',
    custom: '护眼模式',
    original: '原始样式'
  };

  return names[themeName] || themeName;
}

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'changeTheme') {
    const applied = applyTheme(request.theme);
    sendResponse({
      message: applied ? `已切换到${getThemeName(request.theme)}` : '未知主题'
    });
    return true;
  }

  if (request.action === 'resetTheme') {
    resetTheme();
    sendResponse({ message: '已恢复网页原始样式' });
    return true;
  }

  if (request.action === 'getStatus') {
    sendResponse({ currentTheme: getThemeName(currentTheme) });
    return true;
  }

  sendResponse({ message: '未知操作' });
  return true;
});

/* 与 popup 写入的 currentTheme 对齐：刷新或新开标签后恢复上次主题 */
chrome.storage.local.get(['currentTheme'], (result) => {
  const saved = result?.currentTheme;
  if (saved && themes[saved]) {
    applyTheme(saved);
  }
});
