// 主题和语言状态
let currentTheme = 'light';
let currentLang = 'zh';

// DOM元素
let body, themeToggle, langToggle, house, homePage, roomPage, backBtn;

// 初始化
function init() {
    try {
        // 获取DOM元素
        body = document.body;
        themeToggle = document.getElementById('theme-toggle');
        langToggle = document.getElementById('lang-toggle');
        house = document.getElementById('house');
        homePage = document.getElementById('home-page');
        roomPage = document.getElementById('room-page');
        backBtn = document.getElementById('back-btn');
        
        // 检查元素是否存在
        if (!themeToggle || !langToggle || !house || !homePage || !roomPage || !backBtn) {
            console.error('Some DOM elements are missing:', {
                themeToggle: !!themeToggle,
                langToggle: !!langToggle,
                house: !!house,
                homePage: !!homePage,
                roomPage: !!roomPage,
                backBtn: !!backBtn
            });
            return;
        }
        
        // 从localStorage加载保存的主题和语言
        const savedTheme = localStorage.getItem('theme');
        const savedLang = localStorage.getItem('lang');
        
        if (savedTheme) {
            currentTheme = savedTheme;
            applyTheme(currentTheme);
        }
        
        if (savedLang) {
            currentLang = savedLang;
            applyLanguage(currentLang);
        }
        
        // 绑定事件
        themeToggle.addEventListener('click', toggleTheme);
        langToggle.addEventListener('click', toggleLanguage);
        house.addEventListener('click', enterRoom);
        backBtn.addEventListener('click', goBack);
        
        // 添加鼠标悬停效果
        house.addEventListener('mouseenter', () => {
            house.style.cursor = 'pointer';
        });
        
        // 更新UI
        updateThemeIcon();
        updateLangText();
        
        console.log('Website initialized successfully');
    } catch (error) {
        console.error('Error initializing:', error);
    }
}

// 等待DOM加载完成
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}

// 主题切换
function toggleTheme() {
    try {
        currentTheme = currentTheme === 'light' ? 'dark' : 'light';
        applyTheme(currentTheme);
        updateThemeIcon();
        localStorage.setItem('theme', currentTheme);
    } catch (error) {
        console.error('Error toggling theme:', error);
    }
}

function applyTheme(theme) {
    if (theme === 'dark') {
        body.classList.add('dark-theme');
        body.classList.remove('light-theme');
    } else {
        body.classList.add('light-theme');
        body.classList.remove('dark-theme');
    }
}

function updateThemeIcon() {
    const icon = themeToggle.querySelector('.theme-icon');
    icon.textContent = currentTheme === 'light' ? '🌙' : '☀️';
}

// 语言切换
function toggleLanguage() {
    try {
        currentLang = currentLang === 'zh' ? 'en' : 'zh';
        applyLanguage(currentLang);
        updateLangText();
        localStorage.setItem('lang', currentLang);
    } catch (error) {
        console.error('Error toggling language:', error);
    }
}

function applyLanguage(lang) {
    // 更新所有带有data-zh和data-en属性的元素
    const elements = document.querySelectorAll('[data-zh]');
    elements.forEach(element => {
        if (lang === 'zh') {
            element.textContent = element.getAttribute('data-zh');
        } else {
            element.textContent = element.getAttribute('data-en');
        }
    });
    
    // 更新HTML lang属性
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
}

function updateLangText() {
    const langText = langToggle.querySelector('.lang-text');
    langText.textContent = currentLang === 'zh' ? 'EN' : '中文';
}

// 进入房间
function enterRoom() {
    if (!house || !homePage || !roomPage) return;
    
    // 添加点击动画
    house.style.animation = 'none';
    house.style.transform = 'scale(0.9)';
    house.style.transition = 'transform 0.2s ease';
    
    setTimeout(() => {
        // 切换页面
        homePage.classList.remove('active');
        roomPage.classList.add('active');
        
        // 重置房子样式（当返回时会重新应用动画）
        house.style.transform = '';
        house.style.transition = '';
    }, 200);
}

// 返回首页
function goBack() {
    if (!house || !homePage || !roomPage) return;
    
    roomPage.classList.remove('active');
    homePage.classList.add('active');
    
    // 重置房子动画和样式
    house.style.animation = '';
    house.style.transform = '';
    house.style.transition = '';
}

// 添加键盘支持
document.addEventListener('keydown', (e) => {
    // 避免在输入框中触发快捷键
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') {
        return;
    }
    
    // ESC键返回首页
    if (e.key === 'Escape' && roomPage && roomPage.classList.contains('active')) {
        goBack();
    }
    
    // T键切换主题
    if ((e.key === 't' || e.key === 'T') && themeToggle) {
        toggleTheme();
    }
    
    // L键切换语言
    if ((e.key === 'l' || e.key === 'L') && langToggle) {
        toggleLanguage();
    }
});

// 添加触摸支持（移动设备）
let touchStartX = 0;
let touchStartY = 0;

document.addEventListener('touchstart', (e) => {
    touchStartX = e.touches[0].clientX;
    touchStartY = e.touches[0].clientY;
});

document.addEventListener('touchend', (e) => {
    if (!touchStartX || !touchStartY) return;
    
    const touchEndX = e.changedTouches[0].clientX;
    const touchEndY = e.changedTouches[0].clientY;
    
    const diffX = touchStartX - touchEndX;
    const diffY = touchStartY - touchEndY;
    
    // 右滑返回（在房间页面）
    if (roomPage.classList.contains('active') && diffX < -50 && Math.abs(diffY) < 50) {
        goBack();
    }
    
    touchStartX = 0;
    touchStartY = 0;
});

