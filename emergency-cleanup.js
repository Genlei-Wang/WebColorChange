// 紧急清理脚本 - 清除所有网页背景切换器的残留样式和数据
// 请在浏览器控制台中运行此脚本来立即清理残留效果

(function() {
  console.log('开始清理网页背景切换器的残留样式...');
  
  // 1. 移除所有相关的样式元素
  const allStyles = document.querySelectorAll('style[id*="web-color"], style[id*="theme"], #web-color-changer-styles');
  console.log('找到样式元素:', allStyles.length);
  allStyles.forEach(style => {
    console.log('移除样式元素:', style.id || style.textContent.substring(0, 50));
    style.remove();
  });
  
  // 2. 重置HTML和Body的内联样式
  document.documentElement.style.backgroundColor = '';
  document.documentElement.style.color = '';
  document.body.style.backgroundColor = '';
  document.body.style.color = '';
  console.log('已重置HTML和Body的内联样式');
  
  // 3. 清除Chrome扩展的本地存储
  if (typeof chrome !== 'undefined' && chrome.storage) {
    chrome.storage.local.clear(() => {
      console.log('已清除Chrome扩展存储');
    });
  }
  
  // 4. 清除localStorage中可能的相关数据
  const keysToRemove = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key && (key.includes('theme') || key.includes('color') || key.includes('background'))) {
      keysToRemove.push(key);
    }
  }
  keysToRemove.forEach(key => {
    localStorage.removeItem(key);
    console.log('移除localStorage项:', key);
  });
  
  // 5. 移除所有可能的主题类名
  document.body.className = document.body.className.replace(/\b(dark-theme|light-theme|custom-theme|theme-\w+)\b/g, '');
  document.documentElement.className = document.documentElement.className.replace(/\b(dark-theme|light-theme|custom-theme|theme-\w+)\b/g, '');
  
  // 6. 强制刷新页面样式
  const allElements = document.querySelectorAll('*');
  let resetCount = 0;
  allElements.forEach(el => {
    if (el.style.backgroundColor || el.style.color) {
      el.style.backgroundColor = '';
      el.style.color = '';
      resetCount++;
    }
  });
  
  console.log(`清理完成! 重置了 ${resetCount} 个元素的样式`);
  console.log('建议刷新页面以确保完全恢复原始样式');
  
  // 7. 显示清理结果
  alert('网页背景切换器残留样式清理完成!\n\n' + 
        '- 移除了 ' + allStyles.length + ' 个样式元素\n' +
        '- 重置了 ' + resetCount + ' 个元素样式\n' +
        '- 清除了相关存储数据\n\n' +
        '建议现在刷新页面以确保完全恢复!');
        
})();

// 如果需要在所有标签页中执行清理，请将以下代码复制到每个标签页的控制台中运行
console.log('紧急清理脚本已加载，如需在其他标签页清理，请复制此脚本到对应页面的控制台运行');