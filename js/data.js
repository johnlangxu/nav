/* ==========================================================================
   极简苹果风格 · 起始页精选数据（只保留最高频实用的标签与站点）
   ========================================================================== */

window.NAV_DEFAULTS = (() => {
  // Apple System Colors for bookmark squircle icons
  const ACCENT_COLORS = [
    '#0071E3', // Apple Blue
    '#5856D6', // Apple Indigo
    '#34C759', // Apple Green
    '#FF9500', // Apple Orange
    '#FF3B30', // Apple Red
    '#AF52DE', // Apple Purple
    '#00A3BF', // Teal
    '#1D1D1F', // Graphite
  ];

  // Streamlined top 5 search engines
  const SEARCH_ENGINES = [
    {
      id: 'bing',
      name: '必应',
      placeholder: '搜索网页、直达书签，或输入 =128*36 即时计算',
      url: 'https://www.bing.com/search?q=',
    },
    {
      id: 'google',
      name: 'Google',
      placeholder: '在 Google 搜索全球网页…',
      url: 'https://www.google.com/search?q=',
    },
    {
      id: 'baidu',
      name: '百度',
      placeholder: '百度一下，查找中文信息…',
      url: 'https://www.baidu.com/s?wd=',
    },
    {
      id: 'github',
      name: 'GitHub',
      placeholder: '在 GitHub 搜索开源仓库与代码…',
      url: 'https://github.com/search?q=',
    },
    {
      id: 'bilibili',
      name: 'B站',
      placeholder: '在 Bilibili 搜索教程与视频…',
      url: 'https://search.bilibili.com/all?keyword=',
    },
  ];

  // Clean SF-Symbols-inspired vector glyphs (100% offline sharp)
  const BRAND_ICONS = {
    sparkles: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 5.6L19.5 10.5l-5.6 1.9L12 18l-1.9-5.6L4.5 10.5l5.6-1.9z"/><path d="M19 3l.7 2L21.7 5.7l-2 .7-.7 2-.7-2-2-.7 2-.7z"/></svg>`,
    chat: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>`,
    cpu: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="6" width="12" height="12" rx="2.5"/><path d="M9 1v3M15 1v3M9 20v3M15 20v3M20 9h3M20 15h3M1 9h3M1 15h3"/></svg>`,
    zap: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>`,
    github: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.48 2 2 6.58 2 12.23c0 4.52 2.87 8.35 6.84 9.7.5.1.68-.22.68-.49 0-.24-.01-.88-.01-1.72-2.78.62-3.37-1.37-3.37-1.37-.45-1.18-1.11-1.49-1.11-1.49-.91-.64.07-.63.07-.63 1 .07 1.53 1.05 1.53 1.05.9 1.57 2.35 1.12 2.92.85.09-.66.35-1.12.64-1.38-2.22-.26-4.56-1.14-4.56-5.07 0-1.12.39-2.03 1.03-2.75-.1-.26-.45-1.3.1-2.71 0 0 .84-.27 2.75 1.05a9.35 9.35 0 0 1 5 0c1.91-1.32 2.75-1.05 2.75-1.05.55 1.41.2 2.45.1 2.71.64.72 1.03 1.63 1.03 2.75 0 3.94-2.34 4.81-4.57 5.06.36.32.68.94.68 1.9 0 1.37-.01 2.47-.01 2.81 0 .27.18.6.69.49A10.24 10.24 0 0 0 22 12.23C22 6.58 17.52 2 12 2z"/></svg>`,
    code: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>`,
    book: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/></svg>`,
    terminal: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/></svg>`,
    pen: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19l7-7 3 3-7 7-3-3z"/><path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"/><path d="M2 2l7.586 7.586"/><circle cx="11" cy="11" r="2"/></svg>`,
    compass: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>`,
    flame: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.07-2.14-.22-4.05 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.15.43-2.29 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></svg>`,
    play: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="5" width="20" height="14" rx="4"/><polygon points="10 9 15 12 10 15 10 9" fill="currentColor"/></svg>`,
    music: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>`,
    globe: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>`,
    layers: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>`,
    translate: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="m5 8 6 6"/><path d="m4 14 6-6 2-3"/><path d="M2 5h12"/><path d="M7 2h1"/><path d="m22 22-5-10-5 10"/><path d="M14 18h6"/></svg>`,
  };

  // Only the 4 cleanest, most practical everyday tags
  const DEFAULT_CATEGORIES = [
    { id: 'ai', name: 'AI' },
    { id: 'dev', name: '开发' },
    { id: 'read', name: '资讯' },
    { id: 'life', name: '影音' },
  ];

  // 17 crisp, high-frequency everyday bookmarks — uses real official site/app icons
  const DEFAULT_BOOKMARKS = [
    // AI
    {
      id: 'bm-gemini',
      title: 'Gemini',
      url: 'https://gemini.google.com',
      iconHost: 'gemini.google.com',
      desc: 'Google 多模态 AI 助手',
      category: 'ai',
      color: '#0071E3',
      pinned: true,
      clicks: 0,
    },
    {
      id: 'bm-chatgpt',
      title: 'ChatGPT',
      url: 'https://chatgpt.com',
      iconHost: 'chatgpt.com',
      desc: '通用对话与编程写作',
      category: 'ai',
      color: '#10A37F',
      pinned: true,
      clicks: 0,
    },
    {
      id: 'bm-deepseek',
      title: 'DeepSeek',
      url: 'https://chat.deepseek.com',
      iconHost: 'deepseek.com',
      desc: '深度推理与中文问答',
      category: 'ai',
      color: '#4D6BFE',
      pinned: true,
      clicks: 0,
    },
    {
      id: 'bm-kimi',
      title: 'Kimi',
      url: 'https://kimi.moonshot.cn',
      iconHost: 'kimi.moonshot.cn',
      desc: '长文档阅读与联网总结',
      category: 'ai',
      color: '#1D1D1F',
      pinned: false,
      clicks: 0,
    },

    // 开发
    {
      id: 'bm-github',
      title: 'GitHub',
      url: 'https://github.com',
      iconHost: 'github.com',
      desc: '开源项目与代码托管',
      category: 'dev',
      color: '#1D1D1F',
      pinned: true,
      clicks: 0,
    },
    {
      id: 'bm-mdn',
      title: 'MDN 文档',
      url: 'https://developer.mozilla.org/zh-CN/',
      iconHost: 'developer.mozilla.org',
      desc: '权威 Web 开发参考手册',
      category: 'dev',
      color: '#0071E3',
      pinned: false,
      clicks: 0,
    },
    {
      id: 'bm-excalidraw',
      title: 'Excalidraw',
      url: 'https://excalidraw.com',
      iconHost: 'excalidraw.com',
      desc: '极简手绘风在线白板',
      category: 'dev',
      color: '#6965DB',
      pinned: true,
      clicks: 0,
    },
    {
      id: 'bm-ittools',
      title: 'IT-Tools',
      url: 'https://it-tools.tech',
      iconHost: 'it-tools.tech',
      desc: '开发者在线实用工具箱',
      category: 'dev',
      color: '#1EA54C',
      pinned: false,
      clicks: 0,
    },
    {
      id: 'bm-deepl',
      title: 'DeepL 翻译',
      url: 'https://www.deepl.com/translator',
      iconHost: 'deepl.com',
      desc: '精准自然的多语种翻译',
      category: 'dev',
      color: '#0F2B46',
      pinned: false,
      clicks: 0,
    },

    // 资讯
    {
      id: 'bm-hellogithub',
      title: 'HelloGitHub',
      url: 'https://hellogithub.com',
      iconHost: 'hellogithub.com',
      desc: '发现有趣易上手的开源软件',
      category: 'read',
      color: '#0071E3',
      pinned: true,
      clicks: 0,
    },
    {
      id: 'bm-zhihu',
      title: '知乎',
      url: 'https://www.zhihu.com',
      iconHost: 'zhihu.com',
      desc: '中文深度问答与讨论社区',
      category: 'read',
      color: '#0066FF',
      pinned: false,
      clicks: 0,
    },
    {
      id: 'bm-juejin',
      title: '稀土掘金',
      url: 'https://juejin.cn',
      iconHost: 'juejin.cn',
      desc: '中文技术博客与实战专栏',
      category: 'read',
      color: '#1E80FF',
      pinned: false,
      clicks: 0,
    },
    {
      id: 'bm-sspai',
      title: '少数派',
      url: 'https://sspai.com',
      iconHost: 'sspai.com',
      desc: '高效工作流与数字生活',
      category: 'read',
      color: '#D7191A',
      pinned: false,
      clicks: 0,
    },

    // 影音
    {
      id: 'bm-bilibili',
      title: 'Bilibili',
      url: 'https://www.bilibili.com',
      iconHost: 'bilibili.com',
      desc: '教程学习与日常视频',
      category: 'life',
      color: '#FB7299',
      pinned: true,
      clicks: 0,
    },
    {
      id: 'bm-youtube',
      title: 'YouTube',
      url: 'https://www.youtube.com',
      iconHost: 'youtube.com',
      desc: '全球视频与科技频道',
      category: 'life',
      color: '#FF0000',
      pinned: false,
      clicks: 0,
    },
    {
      id: 'bm-weread',
      title: '微信读书',
      url: 'https://weread.qq.com',
      iconHost: 'weread.qq.com',
      desc: '纯净网页版电子书阅读',
      category: 'life',
      color: '#1B88EE',
      pinned: false,
      clicks: 0,
    },
    {
      id: 'bm-music',
      title: '网易云音乐',
      url: 'https://music.163.com',
      iconHost: 'music.163.com',
      desc: '专注工作时的背景歌单',
      category: 'life',
      color: '#C20C0C',
      pinned: false,
      clicks: 0,
    },
  ];

  const QUOTES = [
    '少即是多，专注眼下最重要的一件事。',
    'Stay hungry, stay foolish.',
    '简约是复杂的终极形态。',
    '把重复交给工具，把时间留给创造。',
    '完成比完美更重要，先开始，再打磨。',
    '细节不是细枝末节，细节成就设计。',
  ];

  function getNextNewYear() {
    const now = new Date();
    const nextYear = now.getFullYear() + 1;
    return {
      title: `距离 ${nextYear} 新年`,
      date: `${nextYear}-01-01`,
    };
  }

  return {
    ACCENT_COLORS,
    SEARCH_ENGINES,
    BRAND_ICONS,
    DEFAULT_CATEGORIES,
    DEFAULT_BOOKMARKS,
    QUOTES,
    DEFAULT_SETTINGS: {
      theme: 'light',
      density: 'comfortable',
      engine: 'bing',
      nickname: 'Lang',
      showWidgets: true,
      showSeconds: false,
      openInNewTab: true,
      customBg: '',
      zenMode: false,
      sortMode: 'custom',
      pomoSound: true,
    },
    DEFAULT_TODOS: [
      { id: 'td-1', text: '把最常用的 3 个网站加入书签', done: false },
      { id: 'td-2', text: '试试右上角一键切换浅色 / 深色模式', done: false },
      { id: 'td-3', text: '按 Ctrl+K 体验聚焦搜索面板', done: false },
    ],
    DEFAULT_COUNTDOWN: getNextNewYear(),
  };
})();
