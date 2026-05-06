// 立即清理任何可能的残留样式（防止页面刷新时样式残留）
(function() {
  const residualStyles = document.querySelectorAll('#web-color-changer-styles, style[id*="web-color"], style[id*="theme"]');
  residualStyles.forEach(style => style.remove());
})();

// 全局变量
let currentTheme = 'original';
let originalStyles = new Map();
let customStyleElement = null;

// 配置对象
const config = {
  lightTheme: {
    backgroundColor: '#FFFFFF',
    textColor: '#000000',
    linkColor: '#0066CC'
  },
  darkTheme: {
    backgroundColor: '#1E1E1E',
    textColor: '#E0E0E0',
    linkColor: '#66B3FF'
  },
  eyeProtectionTheme: {
    backgroundColor: '#F5F5DC',
    textColor: '#2F4F2F',
    linkColor: '#8B4513'
  }
};

// 颜色处理工具函数
const colorUtils = {
  // 解析颜色为RGB
  parseColor(color) {
    const div = document.createElement('div');
    div.style.color = color;
    document.body.appendChild(div);
    const rgb = getComputedStyle(div).color;
    document.body.removeChild(div);
    const match = rgb.match(/\d+/g);
    return match ? { r: parseInt(match[0]), g: parseInt(match[1]), b: parseInt(match[2]) } : null;
  },
  
  // 计算颜色亮度
  getLuminance(r, g, b) {
    const [rs, gs, bs] = [r, g, b].map(c => {
      c = c / 255;
      return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
  },
  
  // 判断是否为浅色
  isLightColor(r, g, b) {
    return this.getLuminance(r, g, b) > 0.5;
  },
  
  // 智能调整背景色
  modifyBackgroundColor(rgb, theme) {
    if (!rgb) return null;
    const { backgroundColor } = theme;
    const targetRgb = this.parseColor(backgroundColor);
    if (!targetRgb) return backgroundColor;
    
    // 如果原色接近透明或白色，直接使用主题色
    if (rgb.r > 240 && rgb.g > 240 && rgb.b > 240) {
      return backgroundColor;
    }
    
    // 保持相对亮度关系
    const originalLum = this.getLuminance(rgb.r, rgb.g, rgb.b);
    const targetLum = this.getLuminance(targetRgb.r, targetRgb.g, targetRgb.b);
    
    if (originalLum < 0.1) return backgroundColor;
    
    const factor = Math.min(1, originalLum * 2);
    return `rgb(${Math.round(targetRgb.r * factor)}, ${Math.round(targetRgb.g * factor)}, ${Math.round(targetRgb.b * factor)})`;
  },
  
  // 智能调整前景色（文本色）
  modifyForegroundColor(rgb, theme) {
    if (!rgb) return null;
    const { textColor } = theme;
    const targetRgb = this.parseColor(textColor);
    if (!targetRgb) return textColor;
    
    // 保持原有的色彩饱和度特征
    const originalLum = this.getLuminance(rgb.r, rgb.g, rgb.b);
    
    // 如果是深色文本在浅色背景上，或浅色文本在深色背景上
    if (originalLum < 0.5) {
      return textColor;
    }
    
    return textColor;
  },
  
  // 智能调整边框色
  modifyBorderColor(rgb, theme) {
    if (!rgb) return null;
    const bgRgb = this.parseColor(theme.backgroundColor);
    if (!bgRgb) return theme.textColor;
    
    // 边框色应该比背景色稍深或稍浅
    const factor = this.isLightColor(bgRgb.r, bgRgb.g, bgRgb.b) ? 0.8 : 1.2;
    return `rgb(${Math.min(255, Math.round(bgRgb.r * factor))}, ${Math.min(255, Math.round(bgRgb.g * factor))}, ${Math.min(255, Math.round(bgRgb.b * factor))})`;
  }
};

// 辅助函数：调整颜色亮度
function adjustColorBrightness(color, amount) {
  const rgb = colorUtils.parseColor(color);
  if (!rgb) return color;
  
  const factor = 1 + amount / 100;
  const r = Math.max(0, Math.min(255, Math.round(rgb.r * factor)));
  const g = Math.max(0, Math.min(255, Math.round(rgb.g * factor)));
  const b = Math.max(0, Math.min(255, Math.round(rgb.b * factor)));
  
  return `rgb(${r}, ${g}, ${b})`;
 }
 
 // 增强主题配置
const themes = {
  light: { 
    backgroundColor: '#ffffff', 
    textColor: '#333333',
    linkColor: '#0066cc',
    borderColor: '#ddd'
  },
  dark: { 
    backgroundColor: '#1a1a1a', 
    textColor: '#e0e0e0',
    linkColor: '#66b3ff',
    borderColor: '#555'
  },
  custom: { 
    backgroundColor: '#f5f5dc', 
    textColor: '#2c2c2c',
    linkColor: '#0066aa',
    borderColor: '#ddd'
  }
};

// 智能UI元素检测配置 - 基于 darkreader 的选择器策略
const uiDetectionConfig = {
  // 需要保护的功能性元素（保持原始样式）
  protectedSelectors: [
    'img', 'canvas', 'video', 'audio', 'iframe', 'embed', 'object',
    '[class*="logo"]', '[class*="brand"]', '[class*="avatar"]',
    '[class*="chart"]', '[class*="graph"]', '[class*="diagram"]',
    'svg[class*="logo"]', 'svg[class*="brand"]', 'svg[class*="avatar"]',
    '[style*="background-image"]', '[data-background]',
    'button[class*="close"]',
    '[role="button"][aria-label*="close"]',
    '.modal-close',
    '.dialog-close',
    'input[type="file"]',
    'input[type="range"]',
    'progress',
    'meter',
    // 保护有背景图的元素
    '[style*="background-image: url"]',
    '[data-src]', '[data-background-image]'
  ],
  
  // 按钮和交互元素选择器
  buttonSelectors: [
    'button:not([disabled]):not([class*="close"]):not([aria-label*="close"])',
    'input[type="button"]:not([disabled])',
    'input[type="submit"]:not([disabled])',
    'input[type="reset"]:not([disabled])',
    '[role="button"]:not([disabled]):not([class*="close"]):not([aria-label*="close"])',
    '.btn:not([disabled]):not([class*="close"])',
    '.button:not([disabled]):not([class*="close"])',
    'a[class*="btn"]:not([disabled]):not([class*="close"])',
    '.tab:not([class*="close"])',
    '.tab-item:not([class*="close"])',
    '[class*="menu-item"]:not([class*="close"])',
    '[class*="nav-item"]:not([class*="close"])',
    '[class*="btn"]:not([class*="close"]), [class*="button"]:not([class*="close"])', 
    '.clickable:not([class*="close"])', '.interactive:not([class*="close"])',
    '[onclick]:not([class*="close"]):not(img):not(svg)', '[data-action]:not([class*="close"]):not(img):not(svg)'
  ],
  
  // 图标和装饰元素选择器
  iconSelectors: [
    'i:not([class*="logo"]):not([class*="brand"])', 
    'svg:not([class*="logo"]):not([class*="brand"]):not([style*="background-image"])',
    '[class*="icon"]:not(img):not(svg[class*="logo"]):not(svg[class*="brand"])', 
    '[class*="fa-"]:not(img)', '.material-icons',
    '[class*="iconfont"]:not(img)', '[class*="symbol"]:not(img)', '[class*="emoji"]:not(img)'
  ],
  
  // 文本内容选择器
  textSelectors: [
    'p:not(:empty)', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'span:not(:empty)', 'div:not(:empty)', 'li:not(:empty)', 'td:not(:empty)', 'th:not(:empty)',
    'dt', 'dd', 'blockquote', 'pre', 'code:not(:empty)', 'label:not(:empty)', 'legend:not(:empty)', 'figcaption:not(:empty)',
    '.text', '.title', '.subtitle', '.heading',
    '.description', '.summary', '.content-text', '.post-content', '.article-content',
    '.message', '.comment', '.note',
    '[class*="text"]:not(:empty)', '[class*="content"]:not(:empty)', 
    '[class*="desc"]:not(:empty)', '[class*="title"]:not(:empty)'
  ],
  
  // 容器和布局选择器
  containerSelectors: [
    'main', 'article', 'section', 'aside', 'nav', 'header', 'footer', 'div:not(:empty)',
    '.content', '.main-content', '.page-content', '.post-content',
    '.container', '.wrapper', '.inner', '.page', '.layout',
    '[role="main"]', '[role="navigation"]', '[role="banner"]', '[role="contentinfo"]',
    '.sidebar', '.menu', '.nav', '.navbar', '.toolbar', '.panel',
    '.card', '.box', '.block', '.section', '.area', '.region',
    '.widget', '.component', '.module', '.item', '.entry',
    '.post', '.comment', '.message', '.notification',
    '.header', '.footer', '.main-header', '.main-footer',
    '[class*="container"]', '[class*="wrapper"]', '[class*="content"]',
    '[class*="layout"]', '[class*="page"]', '[class*="main"]',
    '[class*="body"]', '[class*="inner"]', '[class*="outer"]',
    '[data-role="content"]', '[data-content]',
    'form', 'fieldset', 'table', 'tbody', 'thead', 'tfoot'
  ],
  
  // 输入和表单元素选择器
  inputSelectors: [
    'input:not([type="hidden"]):not([type="file"]):not([type="range"])',
    'textarea',
    'select',
    'option',
    '[contenteditable="true"]'
  ],
  
  // 边框相关选择器
  borderSelectors: [
    '[class*="border"]',
    '[style*="border"]', 
    'hr',
    'table, th, td',
    '.divider',
    '[class*="separator"]'
  ]
};

// 创建自定义样式元素
function createCustomStyleElement() {
  if (!customStyleElement) {
    customStyleElement = document.createElement('style');
    customStyleElement.id = 'web-color-changer-styles';
    document.head.appendChild(customStyleElement);
  }
  return customStyleElement;
}

// 辅助函数：调整颜色亮度
function adjustColorBrightness(color, percent) {
  const rgb = colorUtils.parseColor(color);
  if (!rgb) return color;
  
  const factor = 1 + percent / 100;
  const r = Math.min(255, Math.max(0, Math.round(rgb.r * factor)));
  const g = Math.min(255, Math.max(0, Math.round(rgb.g * factor)));
  const b = Math.min(255, Math.max(0, Math.round(rgb.b * factor)));
  
  return `rgb(${r}, ${g}, ${b})`;
}

// CSS属性修改器 - 基于darkreader的颜色处理策略
const cssPropertyModifiers = {
  // 背景相关属性
  background: (value, theme) => {
    if (value.includes('url(') || value.includes('gradient')) {
      return value; // 保持图片和渐变不变
    }
    const rgb = colorUtils.parseColor(value);
    return colorUtils.modifyBackgroundColor(rgb, theme) || theme.backgroundColor;
  },
  
  'background-color': (value, theme) => {
    if (value === 'transparent' || value === 'inherit' || value === 'initial') {
      return value;
    }
    const rgb = colorUtils.parseColor(value);
    return colorUtils.modifyBackgroundColor(rgb, theme) || theme.backgroundColor;
  },
  
  // 文本颜色相关属性
  color: (value, theme) => {
    if (value === 'transparent' || value === 'inherit' || value === 'initial') {
      return value;
    }
    const rgb = colorUtils.parseColor(value);
    return colorUtils.modifyForegroundColor(rgb, theme) || theme.textColor;
  },
  
  // 边框相关属性
  'border-color': (value, theme) => {
    const rgb = colorUtils.parseColor(value);
    return colorUtils.modifyBorderColor(rgb, theme);
  },
  
  'border-top-color': (value, theme) => cssPropertyModifiers['border-color'](value, theme),
  'border-right-color': (value, theme) => cssPropertyModifiers['border-color'](value, theme),
  'border-bottom-color': (value, theme) => cssPropertyModifiers['border-color'](value, theme),
  'border-left-color': (value, theme) => cssPropertyModifiers['border-color'](value, theme),
  
  'outline-color': (value, theme) => cssPropertyModifiers['border-color'](value, theme),
  
  // 填充相关（SVG）
  fill: (value, theme) => {
    if (value === 'none' || value === 'transparent') return value;
    const rgb = colorUtils.parseColor(value);
    return colorUtils.modifyForegroundColor(rgb, theme) || theme.textColor;
  },
  
  stroke: (value, theme) => {
    if (value === 'none' || value === 'transparent') return value;
    const rgb = colorUtils.parseColor(value);
    return colorUtils.modifyBorderColor(rgb, theme);
  }
};

// 智能CSS生成器 - 基于darkreader的策略
function generateSmartCSS(theme) {
  const { backgroundColor, textColor, linkColor } = theme;
  
  // 判断是否为暗色主题
  const isDarkTheme = theme === themes.darkTheme;
  
  // 计算衍生颜色
  const buttonBgColor = adjustColorBrightness(backgroundColor, isDarkTheme ? 20 : -10);
  const inputBgColor = adjustColorBrightness(backgroundColor, isDarkTheme ? 10 : -5);
  const borderColor = adjustColorBrightness(backgroundColor, isDarkTheme ? 30 : -30);
  
  let css = `
    /* ==== 基础页面样式 ==== */
    html {
      background-color: ${backgroundColor} !important;
      color: ${textColor} !important;
    }
    
    body {
      background-color: ${backgroundColor} !important;
      color: ${textColor} !important;
    }
    
    /* ==== 保护功能性元素 - 重置为初始状态 ==== */
    ${uiDetectionConfig.protectedSelectors.join(',\n    ')} {
      background: initial !important;
      background-color: initial !important;
      color: initial !important;
      opacity: initial !important;
      fill: initial !important;
      filter: initial !important;
      border-color: initial !important;
    }
    
    /* ==== 特殊保护：图片和媒体元素 ==== */
    img, canvas, video, audio, iframe, embed, object {
      filter: none !important;
      opacity: 1 !important;
      background: none !important;
    }
    
    /* ==== 保护背景图像 ==== */
    [style*="background-image"], [data-background], [data-src] {
      filter: none !important;
    }
    
    /* ==== 图标样式处理 ==== */
    ${uiDetectionConfig.iconSelectors.join(',\n    ')} {
      color: ${textColor} !important;
      fill: ${textColor} !important;
    }
    
    /* 按钮内的图标应保持按钮的对比色 */
    ${uiDetectionConfig.buttonSelectors.map(s => s + ' i, ' + s + ' svg, ' + s + ' [class*="icon"]').join(',\n    ')} {
      color: ${textColor} !important;
      fill: ${textColor} !important;
    }
    
    /* 链接内的图标应保持链接色 */
    a i, a svg, a [class*="icon"] {
      color: ${linkColor} !important;
      fill: ${linkColor} !important;
    }
    
    /* 确保图标在悬停时有正确的颜色 */
    a:hover i, a:hover svg, a:hover [class*="icon"] {
      color: ${adjustColorBrightness(linkColor, 15)} !important;
      fill: ${adjustColorBrightness(linkColor, 15)} !important;
    }
  `;
  
  // 容器样式 - 最重要的背景覆盖
  if (uiDetectionConfig.containerSelectors.length > 0) {
    css += `
    /* ==== 容器和布局元素 ==== */
    ${uiDetectionConfig.containerSelectors.join(',\n    ')} {
      background-color: ${backgroundColor} !important;
    }
    
    /* 容器内的直接子元素背景 */
    ${uiDetectionConfig.containerSelectors.map(s => s + ' > *').join(',\n    ')} {
      background-color: inherit !important;
    }
    `;
  }
  
  // 文本样式
  if (uiDetectionConfig.textSelectors.length > 0) {
    css += `
    /* ==== 文本内容样式 ==== */
    ${uiDetectionConfig.textSelectors.join(',\n    ')} {
      color: ${textColor} !important;
    }
    `;
  }
  
  // 按钮和交互元素样式
  if (uiDetectionConfig.buttonSelectors.length > 0) {
    css += `
    /* ==== 按钮和交互元素 ====*/
    ${uiDetectionConfig.buttonSelectors.join(',\n    ')} {
      background-color: ${buttonBgColor} !important;
      color: ${textColor} !important;
      border-color: ${borderColor} !important;
      opacity: 1 !important;
    }
    
    /* 按钮悬停状态 */
    ${uiDetectionConfig.buttonSelectors.map(s => s + ':hover').join(',\n    ')} {
      background-color: ${adjustColorBrightness(buttonBgColor, 15)} !important;
      opacity: 0.9 !important;
    }
    
    /* 按钮激活状态 */
    ${uiDetectionConfig.buttonSelectors.map(s => s + ':active').join(',\n    ')} {
      background-color: ${adjustColorBrightness(buttonBgColor, -10)} !important;
      opacity: 0.8 !important;
    }
    
    /* 主要按钮样式 */
    .btn-primary, .button-primary, [class*="primary"] {
      background-color: ${isDarkTheme ? '#4a9eff' : '#007bff'} !important;
      color: white !important;
      border-color: ${isDarkTheme ? '#4a9eff' : '#007bff'} !important;
    }
    
    /* 成功按钮样式 */
    .btn-success, .button-success, [class*="success"] {
      background-color: ${isDarkTheme ? '#28a745' : '#28a745'} !important;
      color: white !important;
      border-color: ${isDarkTheme ? '#28a745' : '#28a745'} !important;
    }
    
    /* 危险按钮样式 */
    .btn-danger, .button-danger, [class*="danger"], [class*="delete"] {
      background-color: ${isDarkTheme ? '#dc3545' : '#dc3545'} !important;
      color: white !important;
      border-color: ${isDarkTheme ? '#dc3545' : '#dc3545'} !important;
    }
    `;
  }
  
  // 输入和表单元素
  if (uiDetectionConfig.inputSelectors.length > 0) {
    css += `
    /* ==== 输入和表单元素 ==== */
    ${uiDetectionConfig.inputSelectors.join(',\n    ')} {
      background-color: ${inputBgColor} !important;
      color: ${textColor} !important;
      border-color: ${borderColor} !important;
    }
    
    /* 表单元素焦点状态 */
    ${uiDetectionConfig.inputSelectors.map(s => s + ':focus').join(',\n    ')} {
      border-color: ${linkColor} !important;
      box-shadow: 0 0 0 1px ${linkColor}40 !important;
    }
    `;
  }
  
  // 图标样式
  if (uiDetectionConfig.iconSelectors.length > 0) {
    css += `
    /* ==== 图标和装饰元素 ==== */
    ${uiDetectionConfig.iconSelectors.join(',\n    ')} {
      color: ${textColor} !important;
      fill: ${textColor} !important;
    }
    `;
  }
  
  // 边框相关元素
  if (uiDetectionConfig.borderSelectors.length > 0) {
    css += `
    /* ==== 边框和分隔元素 ==== */
    ${uiDetectionConfig.borderSelectors.join(',\n    ')} {
      border-color: ${borderColor} !important;
    }
    `;
  }
  
  // 特殊元素和高级样式
  css += `
    /* ==== 链接样式 ==== */
    a:not([class*="btn"]):not(.button) {
      color: ${linkColor} !important;
    }
    a:not([class*="btn"]):not(.button):hover,
    a:not([class*="btn"]):not(.button):focus {
      color: ${adjustColorBrightness(linkColor, 20)} !important;
    }
    
    /* ==== 表格样式 ==== */
    table {
      background-color: ${backgroundColor} !important;
      border-color: ${borderColor} !important;
    }
    
    thead, tbody, tfoot {
      background-color: inherit !important;
    }
    
    tr {
      background-color: inherit !important;
    }
    
    tr:nth-child(even) {
      background-color: ${adjustColorBrightness(backgroundColor, isDarkTheme ? 5 : -5)} !important;
    }
    
    td, th {
      background-color: inherit !important;
      color: ${textColor} !important;
      border-color: ${borderColor} !important;
    }
    
    /* ==== 下拉菜单和弹出框 ==== */
    .dropdown, .dropdown-menu, .popup, .modal, .dialog, .tooltip,
    [role="menu"], [role="dialog"], [role="tooltip"], [role="listbox"] {
      background-color: ${adjustColorBrightness(backgroundColor, isDarkTheme ? 10 : -5)} !important;
      color: ${textColor} !important;
      border-color: ${borderColor} !important;
      box-shadow: 0 4px 12px rgba(0, 0, 0, ${isDarkTheme ? '0.3' : '0.1'}) !important;
    }
    
    /* ==== 滚动条样式 ==== */
    ::-webkit-scrollbar {
      background-color: ${backgroundColor} !important;
      width: 12px !important;
      height: 12px !important;
    }
    
    ::-webkit-scrollbar-thumb {
      background-color: ${adjustColorBrightness(backgroundColor, isDarkTheme ? 40 : -40)} !important;
      border-radius: 6px !important;
      border: 2px solid ${backgroundColor} !important;
    }
    
    ::-webkit-scrollbar-thumb:hover {
      background-color: ${adjustColorBrightness(backgroundColor, isDarkTheme ? 60 : -60)} !important;
    }
    
    ::-webkit-scrollbar-track {
      background-color: ${backgroundColor} !important;
      border-radius: 8px !important;
    }
    
    ::-webkit-scrollbar-corner {
      background-color: ${backgroundColor} !important;
    }
    
    /* ==== 选择文本样式 ==== */
    ::selection {
      background-color: ${linkColor}40 !important;
      color: ${textColor} !important;
    }
    
    ::-moz-selection {
      background-color: ${linkColor}40 !important;
      color: ${textColor} !important;
    }
    
    /* ==== 占位符样式 ==== */
    ::placeholder {
      color: ${adjustColorBrightness(textColor, isDarkTheme ? -30 : 30)} !important;
      opacity: 0.7 !important;
    }
    
    ::-webkit-input-placeholder {
      color: ${adjustColorBrightness(textColor, isDarkTheme ? -30 : 30)} !important;
      opacity: 0.7 !important;
    }
    
    ::-moz-placeholder {
      color: ${adjustColorBrightness(textColor, isDarkTheme ? -30 : 30)} !important;
      opacity: 0.7 !important;
    }
    
    :-ms-input-placeholder {
      color: ${adjustColorBrightness(textColor, isDarkTheme ? -30 : 30)} !important;
      opacity: 0.7 !important;
    }
  `;
  
  return css;
}

// 应用主题
function applyTheme(themeName) {
  if (!themes[themeName]) return;
  
  const styleElement = createCustomStyleElement();
  const themeConfig = themes[themeName];
  
  let cssRules = '';
  
  // 直接传递主题配置对象给generateSmartCSS
  cssRules = generateSmartCSS(themeConfig);
  
  styleElement.textContent = cssRules;
  currentTheme = themeName;
  
  // 保存到本地存储
  chrome.storage.local.set({ 
    currentTheme: themeName
  });
}

// 重置主题
function resetTheme() {
  if (customStyleElement) {
    customStyleElement.remove();
    customStyleElement = null;
  }
  
  currentTheme = 'original';
  
  // 清除本地存储
  chrome.storage.local.remove(['currentTheme', 'themeSettings']);
  
  // 强制移除所有可能残留的样式元素
  const existingStyles = document.querySelectorAll('#web-color-changer-styles, style[id*="web-color"], style[id*="theme"]');
  existingStyles.forEach(style => style.remove());
  
  // 重置body和html的样式为初始值
  document.body.style.backgroundColor = '';
  document.body.style.color = '';
  document.documentElement.style.backgroundColor = '';
  document.documentElement.style.color = '';
  
  // 移除所有应用的主题类名（如果有的话）
  document.body.classList.remove('light-theme', 'dark-theme', 'custom-theme');
  document.documentElement.classList.remove('light-theme', 'dark-theme', 'custom-theme');
  
  console.log('主题已完全重置');
}

// 监听来自popup的消息
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  switch (request.action) {
    case 'changeTheme':
      applyTheme(request.theme);
      sendResponse({ message: `已切换到${getThemeName(request.theme)}` });
      break;
      
    case 'resetTheme':
      resetTheme();
      sendResponse({ message: '已恢复网页原始样式' });
      break;
      
    case 'getStatus':
      sendResponse({ currentTheme: getThemeName(currentTheme) });
      break;
      
    default:
      sendResponse({ message: '未知操作' });
  }
  
  return true; // 保持消息通道开放
});

// 获取主题中文名称
function getThemeName(theme) {
  const themeNames = {
    'light': '浅色模式',
    'dark': '深色模式',
    'custom': '护眼模式',
    'original': '原始样式'
  };
  return themeNames[theme] || theme;
}

// 不再自动恢复主题 - 只有用户主动点击插件时才应用主题
// 这样确保网页在未使用插件时保持原始样式


  
// URL变化监听器已移除 - 不再自动重新应用主题
// 用户需要在每个新页面手动选择主题，确保网页默认保持原始样式