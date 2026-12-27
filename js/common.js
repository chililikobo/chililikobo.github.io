document.addEventListener("DOMContentLoaded", function () {
    // --- 1. ヘッダーの読み込み ---
    const headerPlaceholder = document.getElementById('header-placeholder');
    if (headerPlaceholder) {
        fetch('/header.html')
            .then(response => {
                if (!response.ok) throw new Error('Header not found');
                return response.text();
            })
            .then(data => {
                headerPlaceholder.innerHTML = data;
                initLangSwitch(); // 言語スイッチの初期化
                updateNavbarHeightVar(); // 追従CTAバー用のヘッダー高さを更新
            })
            .catch(error => console.error('Error loading header:', error));
    }

    // --- 2. フッターの読み込み ---
    const footerPlaceholder = document.getElementById('footer-placeholder');
    if (footerPlaceholder) {
        fetch('/footer.html')
            .then(response => {
                if (!response.ok) throw new Error('Footer not found');
                return response.text();
            })
            .then(data => {
                footerPlaceholder.innerHTML = data;
                // フッターが読み込まれた後に年号を更新する
                updateYear();
            })
            .catch(error => console.error('Error loading footer:', error));
    }

    // --- 3. スクリーンショット ギャラリーの初期化 ---
    initGallery();

    // --- 4. Pro版プランへのスムーズスクロール初期化 ---
    initProPlansScroll();

    // --- 5. サイドバー法的リンクの自動生成 ---
    initSidebarLegalLinks();

    // --- 6. FAQ アンカーリンク時の自動展開＆スムーズスクロール ---
    initFaqAnchorScroll();

    // --- 7. Product v2 追従スリムCTAバーの初期化 ---
    initStickyCtaBar();

    // --- 8. ホーム画面 製品カテゴリフィルター ---
    initProductFilter();

    // --- 9. GA4 ダウンロード & Gumroad クリック計測 ---
    initAnalyticsTracking();
});

// --- ヘッダーのリンクを英語対応にする ---
function initLangSwitch() {
    const langBtn = document.getElementById('lang-switch');
    if (!langBtn) return;

    const path = window.location.pathname;
    const isEnglish = path.includes('/en/');

    langBtn.innerHTML = isEnglish ? '<i class="bi bi-globe me-1"></i>JP' : '<i class="bi bi-globe me-1"></i>EN';

    // 英語版にいるなら、ナビメニューとロゴの両方を英語版へ飛ばす
    if (isEnglish) {
        // セレクタに a.navbar-brand を追加
        document.querySelectorAll('#header-placeholder a.nav-link, #header-placeholder a.navbar-brand').forEach(link => {
            if (link.id === 'lang-switch') return;
            const originalHref = link.getAttribute('href');
            if (originalHref && originalHref.startsWith('/') && !originalHref.startsWith('/en/')) {
                link.href = '/en' + originalHref;
            }
        });

        const brandLogo = document.querySelector('#header-placeholder .brand-logo');
        if (brandLogo) {
            brandLogo.alt = 'chilili kobo (ちりり工房)';
        }

        const copyTextElement = document.getElementById('copy-link-text');
        if (copyTextElement) {
            copyTextElement.textContent = "Copy URL";
        }
    }

    langBtn.addEventListener('click', function (e) {
        e.preventDefault();
        let targetPath;
        if (isEnglish) {
            targetPath = (path === '/en/' || path === '/en/index.html') ? '/' : path.replace('/en/', '/');
        } else {
            targetPath = (path === '/' || path === '/index.html') ? '/en/' : '/en' + path;
        }
        window.location.href = targetPath.replace('//', '/');
    });

    const currentUrl = encodeURIComponent(window.location.href);
    const pageTitle = encodeURIComponent(document.title); // ページタイトルも取得

    // X (Twitter) のリンクを更新
    const shareX = document.getElementById('share-x');
    if (shareX) {
        shareX.href = `https://x.com/intent/tweet?url=${currentUrl}&text=${pageTitle}`;
    }

    // LINE のリンクを更新
    const shareLine = document.getElementById('share-line');
    if (shareLine) {
        shareLine.href = `https://social-plugins.line.me/lineit/share?url=${currentUrl}`;
    }

    // Facebook のリンクを更新
    const shareFB = document.getElementById('share-fb');
    if (shareFB) {
        shareFB.href = `https://www.facebook.com/sharer/sharer.php?u=${currentUrl}`;
    }
}

// --- フッターの文字とリンクを英語対応にする ---
function updateYear() {
    const yearSpan = document.getElementById('current-year');
    if (yearSpan) {
        yearSpan.textContent = new Date().getFullYear();
    }

    const path = window.location.pathname;
    if (path.includes('/en/')) {
        // テキストの翻訳
        const links = {
            'f-terms': 'Terms of Service',
            'f-privacy': 'Privacy Policy',
            'f-law': 'Commercial Disclosure',
            'f-contact': 'Contact'
        };

        for (const [id, text] of Object.entries(links)) {
            const el = document.getElementById(id);
            if (el) {
                el.textContent = text;
                // リンク先も /en/ 版へ書き換え
                const originalHref = el.getAttribute('href');
                if (originalHref && !originalHref.startsWith('/en/')) {
                    el.href = '/en' + originalHref;
                }
            }
        }
    }
}

// ==========================================
// 共通スクリーンショット ギャラリー機能
// ==========================================
let galleryItems = [];
let currentGalleryIdx = 0;
let galleryModalInstance = null;

function ensureImageModal() {
    let modalEl = document.getElementById('imageModal');
    if (modalEl) return modalEl;

    const path = window.location.pathname;
    const isEnglish = path.includes('/en/');

    const prevLabel = isEnglish ? "Previous image" : "前の画像";
    const nextLabel = isEnglish ? "Next image" : "次の画像";
    const keyHint = isEnglish ? "Navigate with keyboard Left / Right arrow keys" : "キーボードの ← → キーでも移動できます";

    const modalHtml = `
    <div class="modal fade" id="imageModal" tabindex="-1" aria-hidden="true">
        <div class="modal-dialog modal-dialog-centered modal-xl">
            <div class="modal-content bg-dark border-secondary">
                <div class="modal-header border-bottom border-secondary py-2 px-3">
                    <div class="d-flex align-items-center">
                        <span id="galleryTitle" class="fw-bold text-white me-2"></span>
                        <span id="galleryCounter" class="badge bg-secondary"></span>
                    </div>
                    <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal" aria-label="Close"></button>
                </div>
                <div class="modal-body p-0 position-relative text-center bg-black d-flex align-items-center justify-content-center" style="min-height: 350px;">
                    <button type="button" class="gallery-nav-btn prev-btn" onclick="galleryNav(-1)" aria-label="${prevLabel}">
                        <i class="bi bi-chevron-left"></i>
                    </button>
                    <img src="" id="modalImage" class="img-fluid" alt="Screenshot" style="max-height: 75vh; object-fit: contain;">
                    <button type="button" class="gallery-nav-btn next-btn" onclick="galleryNav(1)" aria-label="${nextLabel}">
                        <i class="bi bi-chevron-right"></i>
                    </button>
                </div>
                <div class="modal-footer border-top border-secondary py-2 px-3 justify-content-between">
                    <p id="galleryDesc" class="small text-white-50 mb-0"></p>
                    <span class="small text-white-50 d-none d-md-inline" id="galleryKeyHint"><i class="bi bi-keyboard me-1"></i>${keyHint}</span>
                </div>
            </div>
        </div>
    </div>`;

    document.body.insertAdjacentHTML('beforeend', modalHtml);
    return document.getElementById('imageModal');
}

function initGallery() {
    // ページ内のすべてのスクリーンショットコンテナを取得
    const containers = document.querySelectorAll('.screenshot-container');
    if (containers.length === 0) return;

    // モーダル要素が存在することを確認（無ければ自動注入）
    const modalEl = ensureImageModal();
    if (!modalEl) return;

    galleryItems = [];
    containers.forEach((container, idx) => {
        const img = container.querySelector('img');
        const src = img ? img.getAttribute('src') : '';
        const parentCol = container.closest('[class*="col-"]') || container.parentElement;
        const descBlock = parentCol ? parentCol.querySelector('.screenshot-description') : null;

        const titleEl = descBlock ? descBlock.querySelector('h4, h5, h6') : null;
        const descEl = descBlock ? descBlock.querySelector('p') : null;

        const title = titleEl ? titleEl.textContent.trim() : (img ? img.alt : '');
        const desc = descEl ? descEl.textContent.trim() : '';

        galleryItems.push({ src, title, desc });

        // クリックでギャラリーを開く
        container.style.cursor = 'pointer';
        if (!container.getAttribute('onclick')) {
            container.addEventListener('click', function () {
                openGallery(idx);
            });
        }
    });

    // モーダル内に前へ・次へボタンがなければ自動追加
    const modalBody = modalEl.querySelector('.modal-body');
    if (modalBody && galleryItems.length > 1 && !modalBody.querySelector('.gallery-nav-btn')) {
        const prevBtn = document.createElement('button');
        prevBtn.type = 'button';
        prevBtn.className = 'gallery-nav-btn prev-btn';
        prevBtn.setAttribute('aria-label', 'Previous image');
        prevBtn.innerHTML = '<i class="bi bi-chevron-left"></i>';
        prevBtn.onclick = function (e) {
            e.stopPropagation();
            galleryNav(-1);
        };

        const nextBtn = document.createElement('button');
        nextBtn.type = 'button';
        nextBtn.className = 'gallery-nav-btn next-btn';
        nextBtn.setAttribute('aria-label', 'Next image');
        nextBtn.innerHTML = '<i class="bi bi-chevron-right"></i>';
        nextBtn.onclick = function (e) {
            e.stopPropagation();
            galleryNav(1);
        };

        modalBody.appendChild(prevBtn);
        modalBody.appendChild(nextBtn);
    }

    // キーボードの矢印キーで前後の画像へ移動
    if (!window._galleryKeydownBound) {
        document.addEventListener('keydown', function (e) {
            const currentModal = document.getElementById('imageModal');
            if (currentModal && currentModal.classList.contains('show') && galleryItems.length > 1) {
                if (e.key === 'ArrowLeft') {
                    galleryNav(-1);
                } else if (e.key === 'ArrowRight') {
                    galleryNav(1);
                }
            }
        });
        window._galleryKeydownBound = true;
    }
}

function updateGalleryView() {
    if (galleryItems.length === 0) return;
    const item = galleryItems[currentGalleryIdx];
    const modalImg = document.getElementById('modalImage');
    if (modalImg) {
        modalImg.src = item.src;
        modalImg.alt = item.title || 'Screenshot';
    }

    const titleEl = document.getElementById('galleryTitle');
    if (titleEl) {
        titleEl.textContent = item.title;
    }

    const counterEl = document.getElementById('galleryCounter');
    if (counterEl) {
        if (galleryItems.length > 1) {
            counterEl.textContent = `${currentGalleryIdx + 1} / ${galleryItems.length}`;
            counterEl.style.display = '';
        } else {
            counterEl.style.display = 'none';
        }
    }

    const descEl = document.getElementById('galleryDesc');
    if (descEl) {
        descEl.textContent = item.desc;
    }

    // 画像が1枚だけの場合は前へ・次へボタンおよびキーボード案内を非表示にする
    const modalEl = document.getElementById('imageModal');
    if (modalEl) {
        const navBtns = modalEl.querySelectorAll('.gallery-nav-btn');
        navBtns.forEach(btn => {
            btn.style.display = galleryItems.length > 1 ? '' : 'none';
        });
        const keyHint = modalEl.querySelector('.modal-footer .d-none.d-md-inline, #galleryKeyHint');
        if (keyHint) {
            keyHint.style.display = galleryItems.length > 1 ? '' : 'none';
        }
    }
}

function openGallery(idx) {
    if (galleryItems.length === 0) {
        initGallery();
    }
    if (idx >= 0 && idx < galleryItems.length) {
        currentGalleryIdx = idx;
    }
    updateGalleryView();

    const modalEl = ensureImageModal();
    if (modalEl && typeof bootstrap !== 'undefined') {
        const modal = bootstrap.Modal.getOrCreateInstance ? bootstrap.Modal.getOrCreateInstance(modalEl) : (galleryModalInstance || (galleryModalInstance = new bootstrap.Modal(modalEl)));
        if (modal) {
            modal.show();
        }
    }
}

function galleryNav(direction) {
    if (galleryItems.length === 0) return;
    currentGalleryIdx = (currentGalleryIdx + direction + galleryItems.length) % galleryItems.length;
    updateGalleryView();
}

// 従来の showImage(src) との互換性維持
function showImage(src) {
    if (galleryItems.length === 0) {
        initGallery();
    }
    const idx = galleryItems.findIndex(item => item.src === src);
    if (idx !== -1) {
        openGallery(idx);
    } else {
        const modalImg = document.getElementById('modalImage');
        if (modalImg) {
            modalImg.src = src;
        }
    }
}

// ==========================================
// 共通 Pro版プランへのスムーズスクロール
// ==========================================
function initProPlansScroll() {
    const proPlans = document.getElementById('pro-plans');
    if (!proPlans) return;

    function scrollToProPlans(e) {
        if (e) e.preventDefault();
        const sidebar = document.querySelector('.sticky-sidebar');

        if (window.innerWidth >= 992 && sidebar) {
            // 1. サイドバー内部のスクロール（proPlansをサイドバー表示領域の先頭へ）
            sidebar.scrollTo({
                top: proPlans.offsetTop,
                behavior: 'smooth'
            });

            // 2. ページ全体（window）のスクロール
            // サイドバーがまだ固定位置（ナビ直下）に達していない場合や画面外の場合、
            // サイドバー上部がナビ直下（top: 100px）に来るようページ全体もスクロール
            const sidebarRect = sidebar.getBoundingClientRect();
            if (sidebarRect.top > 110 || sidebarRect.top < 90) {
                const currentScrollY = window.pageYOffset || document.documentElement.scrollTop;
                const targetWindowY = currentScrollY + sidebarRect.top - 100;
                window.scrollTo({
                    top: Math.max(0, targetWindowY),
                    behavior: 'smooth'
                });
            }
        } else {
            proPlans.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }

        try {
            history.replaceState(null, null, '#pro-plans');
        } catch (_) {}

        proPlans.classList.remove('plan-highlight');
        void proPlans.offsetWidth;
        proPlans.classList.add('plan-highlight');
    }

    document.querySelectorAll('a[href="#pro-plans"]').forEach(anchor => {
        anchor.addEventListener('click', scrollToProPlans);
    });

    if (window.location.hash === '#pro-plans') {
        setTimeout(scrollToProPlans, 200);
    }
}

// ==========================================
// 共通 FAQ アンカーリンク時の自動展開＆スクロール
// ==========================================
function initFaqAnchorScroll() {
    function openAndScrollFaq(hash, e) {
        if (!hash || !hash.startsWith('#faq-')) return;
        const headerEl = document.querySelector(hash);
        if (!headerEl || !headerEl.classList.contains('accordion-header')) return;

        if (e) e.preventDefault();

        const btn = headerEl.querySelector('[data-bs-target]');
        const collapseSelector = btn ? btn.getAttribute('data-bs-target') : null;
        const collapseEl = collapseSelector ? document.querySelector(collapseSelector) : null;

        const scrollToHeader = () => {
            headerEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
        };

        if (collapseEl && typeof bootstrap !== 'undefined' && !collapseEl.classList.contains('show')) {
            collapseEl.addEventListener('shown.bs.collapse', scrollToHeader, { once: true });
            bootstrap.Collapse.getOrCreateInstance(collapseEl, { toggle: false }).show();
        }

        scrollToHeader();

        try {
            history.replaceState(null, null, hash);
        } catch (_) {}
    }

    document.querySelectorAll('a[href^="#faq-"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            openAndScrollFaq(this.getAttribute('href'), e);
        });
    });

    if (window.location.hash && window.location.hash.startsWith('#faq-')) {
        setTimeout(() => openAndScrollFaq(window.location.hash), 200);
    }
}

function copyToClipboard() {
    // 現在のページのURLを取得
    const url = window.location.href;

    // パスに "/en/" が含まれているかチェック
    const isEnglish = window.location.pathname.includes('/en/');

    // メッセージの切り替え
    const message = isEnglish
        ? "URL copied to clipboard!"
        : "URLをコピーしました！";

    // クリップボードへのコピー処理
    navigator.clipboard.writeText(url).then(() => {
        alert(message);
    }).catch(err => {
        console.error('Copy failed', err);
    });
}

// ==========================================
// 共通 サイドバー法的リンクの自動生成
// ==========================================
function initSidebarLegalLinks() {
    const sidebar = document.querySelector('.sticky-sidebar');
    if (!sidebar) return;

    // 既に法的リンクが存在する場合は多重追加しない
    if (sidebar.querySelector('a[href*="terms.html"]')) return;

    const path = window.location.pathname;
    const isEnglish = path.includes('/en/');
    const prefix = isEnglish ? '/en' : '';

    const termsText = isEnglish ? 'Terms of Service' : '利用規約';
    const privacyText = isEnglish ? 'Privacy Policy' : 'プライバシーポリシー';
    const lawText = isEnglish ? 'Commercial Disclosure' : '特定商取引法に基づく表記';

    const html = `
    <div class="sidebar-legal-links text-center mb-4">
        <div class="mb-2">
            <a href="${prefix}/terms.html#terms" class="text-secondary small text-decoration-none mx-2 hover-red">${termsText}</a>
            <a href="${prefix}/terms.html#privacy" class="text-secondary small text-decoration-none mx-2 hover-red">${privacyText}</a>
        </div>
        <a href="${prefix}/terms.html#commercial-law" class="text-secondary small text-decoration-none hover-red">${lawText}</a>
    </div>`;

    sidebar.insertAdjacentHTML('beforeend', html);
}

// ==========================================
// Product v2 追従スリムCTAバー & ナビ高さ同期
// ==========================================
function updateNavbarHeightVar() {
    const headerPlaceholder = document.getElementById('header-placeholder');
    if (headerPlaceholder) {
        const h = headerPlaceholder.offsetHeight;
        if (h > 0) {
            document.documentElement.style.setProperty('--navbar-height', `${h}px`);
        }
    }
    const stickyBar = document.querySelector('.sticky-cta-bar');
    if (stickyBar) {
        const sh = stickyBar.offsetHeight;
        if (sh > 0) {
            document.documentElement.style.setProperty('--sticky-bar-height', `${sh}px`);
        }
    }
}

function initStickyCtaBar() {
    const stickyBar = document.querySelector('.sticky-cta-bar');
    if (!stickyBar) return;

    const target = document.querySelector('.hero-cta-group') || document.querySelector('.hero-v2') || document.querySelector('.hero-product');
    if (!target) return;

    updateNavbarHeightVar();
    window.addEventListener('resize', updateNavbarHeightVar);

    if ('IntersectionObserver' in window) {
        const observer = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting && entry.boundingClientRect.top < 0) {
                    stickyBar.classList.add('is-visible');
                } else if (entry.isIntersecting) {
                    stickyBar.classList.remove('is-visible');
                }
            });
        }, { threshold: 0 });
        observer.observe(target);
    } else {
        window.addEventListener('scroll', function () {
            const rect = target.getBoundingClientRect();
            stickyBar.classList.toggle('is-visible', rect.bottom < 0);
        }, { passive: true });
    }
}

// ==========================================
// ホーム画面 製品カテゴリフィルター
// ==========================================
function initProductFilter() {
    const filterBtns = document.querySelectorAll('.home-filter-btn[data-filter]');
    const productCols = document.querySelectorAll('.home-product-col[data-category]');
    if (filterBtns.length === 0 || productCols.length === 0) return;

    filterBtns.forEach((btn) => {
        btn.addEventListener('click', () => {
            const filter = btn.getAttribute('data-filter');

            filterBtns.forEach((b) => {
                const isActive = b === btn;
                b.classList.toggle('active', isActive);
                b.setAttribute('aria-pressed', isActive ? 'true' : 'false');
            });

            productCols.forEach((col) => {
                const cat = col.getAttribute('data-category');
                const show = filter === 'all' || cat === filter;
                col.classList.toggle('d-none', !show);
            });
        });
    });
}

// ==========================================
// GA4 ダウンロード & Gumroad クリック計測
// ==========================================
const GITHUB_REPO_PRODUCTS = {
    'clickcapture': 'ClickCapture',
    'pinsharpico': 'PinSharp ICO',
    'ohnukisanhub': 'Ohnuki-san Hub',
    'robocopyscheduler': 'Robocopy Scheduler',
    'simplestats': 'Simple Stats',
    'aclmigrationchecker': 'ACL Migration Checker',
    'logontime': 'LogonTime',
    'definitelyworking': 'DefinitelyWorking'
};

const GUMROAD_PRODUCTS = {
    'ascvm': { product: 'ClickCapture', defaultPlan: 'subscription' },
    'jmial': { product: 'ClickCapture', defaultPlan: 'lifetime' },
    'rskilq': { product: 'Ohnuki-san Hub', defaultPlan: 'subscription' },
    'eriiyv': { product: 'Ohnuki-san Hub', defaultPlan: 'lifetime' },
    'phbykc': { product: 'Robocopy Scheduler', defaultPlan: 'subscription' },
    'ptkjs': { product: 'Robocopy Scheduler', defaultPlan: 'lifetime' },
    'vefjk': { product: 'PinSharp ICO', defaultPlan: 'lifetime' }
};

function getPageLanguage() {
    if (window.location.pathname.includes('/en/') || (document.documentElement.lang || '').toLowerCase().startsWith('en')) {
        return 'en';
    }
    return 'ja';
}

function getCtaLocation(anchor) {
    if (anchor.dataset && anchor.dataset.ctaLocation) {
        return anchor.dataset.ctaLocation;
    }
    if (anchor.closest('.sticky-cta-bar')) return 'sticky_bar';
    if (anchor.closest('.pricing-card')) return 'pricing_card';
    if (anchor.closest('.free-cta-card')) return 'free_cta_card';
    if (anchor.closest('.home-product-card')) return 'home_card';
    if (anchor.closest('.hero-cta-group, .hero-v2, .hero-section')) return 'hero';
    if (anchor.closest('#header-placeholder, nav.navbar')) return 'header';
    if (anchor.closest('#footer-placeholder, footer')) return 'footer';
    return 'other';
}

function detectFallbackProductName(anchor) {
    const homeCard = anchor.closest('.home-product-card');
    if (homeCard) {
        const titleEl = homeCard.querySelector('.home-product-title');
        if (titleEl) {
            const name = titleEl.textContent.trim();
            if (name) return name;
        }
    }

    const ldScripts = document.querySelectorAll('script[type="application/ld+json"]');
    for (let i = 0; i < ldScripts.length; i++) {
        try {
            const data = JSON.parse(ldScripts[i].textContent);
            const items = Array.isArray(data && data['@graph']) ? data['@graph'] : [data];
            for (let j = 0; j < items.length; j++) {
                const item = items[j];
                if (item && item['@type'] === 'SoftwareApplication' && typeof item.name === 'string') {
                    const name = item.name.trim();
                    if (name && name !== '[TOOL_NAME]') return name;
                }
            }
        } catch (_) {}
    }

    const fallbackEl = document.querySelector('.sticky-cta-title') || document.querySelector('h1.hero-v2-title');
    if (fallbackEl) {
        const name = fallbackEl.textContent.replace(/\s+/g, ' ').trim();
        if (name && name !== '[TOOL_NAME]') return name;
    }

    return '';
}

function detectFallbackPlanType(anchor) {
    const card = anchor.closest('.pricing-card');
    const text = card ? card.textContent : (anchor.textContent || '');
    if (/月額|monthly|\/\s*mo/i.test(text)) return 'monthly';
    if (/年額|yearly|\/\s*yr|\/\s*年/i.test(text)) return 'yearly';
    return 'lifetime';
}

function sendGaEvent(eventName, params) {
    if (typeof window.gtag === 'function') {
        window.gtag('event', eventName, params);
    }
}

function initAnalyticsTracking() {
    if (window._analyticsTrackingBound) return;
    window._analyticsTrackingBound = true;

    document.addEventListener('click', function (e) {
        const anchor = e.target && e.target.closest ? e.target.closest('a[href]') : null;
        if (!anchor) return;

        const rawHref = (anchor.getAttribute('href') || '').trim();
        if (!rawHref || rawHref.startsWith('#') || /^javascript:/i.test(rawHref)) return;

        let url;
        try {
            url = new URL(anchor.href, window.location.href);
        } catch (_) {
            return;
        }

        const host = url.hostname.toLowerCase();

        // Gumroad クリック計測
        if (host === 'gumroad.com' || host.endsWith('.gumroad.com')) {
            const match = url.pathname.match(/^\/l\/([^/?#]+)/i);
            const gumroadCode = match ? match[1] : '';
            const mapped = gumroadCode ? GUMROAD_PRODUCTS[gumroadCode.toLowerCase()] : null;
            const productName = (anchor.dataset && anchor.dataset.productName)
                || (mapped && mapped.product)
                || detectFallbackProductName(anchor)
                || gumroadCode
                || 'unknown';

            let planType;
            if (anchor.dataset && anchor.dataset.planType) {
                planType = anchor.dataset.planType;
            } else if (url.searchParams.get('yearly') === 'true') {
                planType = 'yearly';
            } else if (url.searchParams.get('monthly') === 'true') {
                planType = 'monthly';
            } else if (mapped && mapped.defaultPlan) {
                planType = mapped.defaultPlan;
            } else {
                planType = detectFallbackPlanType(anchor);
            }

            sendGaEvent('gumroad_click', {
                product_name: productName,
                plan_type: planType,
                gumroad_id: gumroadCode || 'unknown',
                cta_location: getCtaLocation(anchor),
                page_lang: getPageLanguage(),
                link_url: url.href
            });
            return;
        }

        // GitHub Releases ダウンロードクリック計測
        if (host === 'github.com') {
            const ghMatch = url.pathname.match(/^\/chililikobo\/([^/]+)\/releases(?:\/(.*))?$/i);
            if (!ghMatch) return;

            const repoName = ghMatch[1];
            const restPath = ghMatch[2] || '';
            const isDirectDownload = /(?:^|\/)download\/[^/]+$/i.test(restPath) || /\.(zip|exe|msi|7z|tar\.gz)$/i.test(url.pathname);
            const isDownloadButton = anchor.classList.contains('btn-v2-primary')
                || anchor.classList.contains('btn-v2-secondary')
                || anchor.classList.contains('home-btn-dl')
                || (anchor.dataset && anchor.dataset.gaEvent === 'download_click');

            if (!isDirectDownload && !isDownloadButton) return;

            const fileName = isDirectDownload
                ? decodeURIComponent(url.pathname.split('/').pop() || '')
                : 'releases_latest';
            const productName = (anchor.dataset && anchor.dataset.productName)
                || GITHUB_REPO_PRODUCTS[repoName.toLowerCase()]
                || detectFallbackProductName(anchor)
                || repoName;

            sendGaEvent('download_click', {
                product_name: productName,
                cta_location: getCtaLocation(anchor),
                file_name: fileName,
                page_lang: getPageLanguage(),
                link_url: url.href
            });
        }
    });
}

// グローバルスコープへの明示的な登録（HTMLのインライン onclick からの確実な呼び出しを担保）
window.openGallery = openGallery;
window.galleryNav = galleryNav;
window.showImage = showImage;
window.copyToClipboard = copyToClipboard;
window.initSidebarLegalLinks = initSidebarLegalLinks;
window.initAnalyticsTracking = initAnalyticsTracking;