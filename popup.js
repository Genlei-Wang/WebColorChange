// 获取当前活动标签页
function getCurrentTab() {
  return new Promise((resolve) => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      resolve(tabs[0]);
    });
  });
}

// 发送消息到content script
function sendMessage(action, data = {}) {
  getCurrentTab().then((tab) => {
    chrome.tabs.sendMessage(tab.id, { action, ...data }, (response) => {
      if (chrome.runtime.lastError) {
        updateStatus('无法连接到页面，请刷新后重试');
      } else {
        updateStatus(response?.message || '操作完成');
      }
    });
  });
}

// 更新状态显示
function updateStatus(message) {
  const statusElement = document.getElementById('status');
  statusElement.textContent = message;
  
  // 3秒后恢复默认状态
  setTimeout(() => {
    statusElement.textContent = '点击按钮切换背景色';
  }, 3000);
}

// 页面加载完成后绑定事件
document.addEventListener('DOMContentLoaded', () => {
  // 浅色模式
  document.getElementById('lightMode').addEventListener('click', () => {
    sendMessage('changeTheme', {
      theme: 'light'
    });
  });

  // 深色模式
  document.getElementById('darkMode').addEventListener('click', () => {
    sendMessage('changeTheme', {
      theme: 'dark'
    });
  });

  // 护眼模式
  document.getElementById('customMode').addEventListener('click', () => {
    sendMessage('changeTheme', {
      theme: 'custom'
    });
  });

  // 恢复原样
  document.getElementById('resetMode').addEventListener('click', () => {
    sendMessage('resetTheme');
  });

  // 获取当前页面状态
  getCurrentTab().then((tab) => {
    chrome.tabs.sendMessage(tab.id, { action: 'getStatus' }, (response) => {
      if (response && response.currentTheme) {
        updateStatus(`当前模式: ${response.currentTheme}`);
      }
    });
  });
});