// ===== 카카오 API 설정 =====
const API_KEY = '42ae2746e096a2584995ad432c431b9a';
const API_URL = 'https://dapi.kakao.com/v3/search/book';

// ===== API 호출 함수 =====
async function searchBooks(query, size = 10, target = '') {
    const params = new URLSearchParams({
        query: query,
        size: size
    });
    if (target) params.append('target', target);

    try {
        const response = await fetch(`${API_URL}?${params}`, {
            headers: {
                'Authorization': `KakaoAK ${API_KEY}`
            }
        });
        const data = await response.json();
        return data.documents || [];
    } catch (error) {
        console.error('API 호출 에러:', error);
        return [];
    }
}

// ===== 가격 포맷 =====
function formatPrice(price) {
    if (!price || price <= 0) return '가격 정보 없음';
    return price.toLocaleString() + '원';
}

// ===== 기본 이미지 =====
function getThumb(book) {
    return book.thumbnail || 'https://via.placeholder.com/120x170/F0EBE3/8B6F5E?text=No+Image';
}

// ===== JSON 이스케이프 =====
function escapeBookData(book) {
    return encodeURIComponent(JSON.stringify(book));
}

// ===== 초기 로딩 =====
document.addEventListener('DOMContentLoaded', function () {
    loadHeroSection();
    loadSubTabBooks('인문학 고전');
    loadBestsellers();
    loadCategoryBooks('novel');
    loadTopicBooks();
    loadMonthlyBooks();
    setupSearch();
    setupTabs();
    setupNavLinks();
    setupScrollTop();
});

// ===== 섹션 1: 알라딘 스타일 히어로 =====
let heroPage = 0;
let heroTabPage = 0;
let heroAutoTimer = null;

// 메인 슬라이더 로드 (키워드로 책 변경)
async function loadHeroSection(keyword) {
    keyword = keyword || '에세이';
    const container = document.getElementById('heroSlider');
    container.innerHTML = '<div class="loading">추천 책을 불러오는 중</div>';

    const books = await searchBooks(keyword, 20);
    if (books.length === 0) {
        container.innerHTML = '<p style="text-align:center;padding:40px;color:#999">책을 불러올 수 없습니다.</p>';
        return;
    }

    // 5권씩 그룹으로 묶기
    const pages = [];
    for (let i = 0; i < books.length; i += 5) {
        pages.push(books.slice(i, i + 5));
    }

    container.innerHTML = pages.map(group => `
        <div class="hero-page">
            ${group.map(book => `
                <img src="${getThumb(book)}" alt="${book.title}" loading="lazy" onclick="showDetail(decodeURIComponent('${escapeBookData(book)}'))" style="cursor:pointer" onerror="this.src='https://via.placeholder.com/120x170/F0EBE3/8B6F5E?text=No+Image'">
            `).join('')}
        </div>
    `).join('');

    heroPage = 0;
    updateHeroSlider();
    startHeroAuto();
}

function slideHero(direction) {
    const track = document.getElementById('heroSlider');
    const totalPages = track.querySelectorAll('.hero-page').length;

    heroPage += direction;
    if (heroPage >= totalPages) heroPage = 0;
    if (heroPage < 0) heroPage = totalPages - 1;

    updateHeroSlider();
    startHeroAuto();
}

function updateHeroSlider() {
    const track = document.getElementById('heroSlider');
    track.style.transform = `translateX(-${heroPage * 100}%)`;
}

function startHeroAuto() {
    if (heroAutoTimer) clearInterval(heroAutoTimer);
    heroAutoTimer = setInterval(() => {
        const track = document.getElementById('heroSlider');
        if (!track) return;
        const totalPages = track.querySelectorAll('.hero-page').length;
        heroPage = (heroPage + 1) % totalPages;
        updateHeroSlider();
    }, 4000);
}

// 1차 탭 클릭 → 메인 슬라이더 변경
async function loadHeroTab(keyword, element) {
    document.querySelectorAll('.hero-tab').forEach(t => t.classList.remove('active'));
    if (element) element.classList.add('active');
    loadHeroSection(keyword);
}

// 2차 서브탭 클릭
function switchSubTab(keyword, element) {
    document.querySelectorAll('.hero-sub-tab').forEach(t => t.classList.remove('active'));
    if (element) element.classList.add('active');
    heroTabPage = 0;
    const indicator = document.getElementById('heroPageIndicator');
    if (indicator) indicator.textContent = '1/1';
    loadSubTabBooks(keyword);
}

// 하단 책 로드 (서브탭용)
async function loadSubTabBooks(keyword) {
    const container = document.getElementById('heroTabBooks');
    container.innerHTML = '<div class="loading">책을 불러오는 중</div>';
    heroTabPage = 0;

    const books = await searchBooks(keyword, 20);

    if (books.length === 0) {
        container.innerHTML = '<p style="text-align:center;padding:40px;color:#999">책을 불러올 수 없습니다.</p>';
        updateHeroTabSlider();
        return;
    }

    // 4권씩 그룹으로 묶기
    const pages = [];
    for (let i = 0; i < books.length; i += 4) {
        pages.push(books.slice(i, i + 4));
    }

    container.innerHTML = pages.map(group => `
        <div class="hero-tab-page">
            ${group.map(book => {
                const title = book.title.length > 22 ? book.title.substring(0, 22) + '...' : book.title;
                const desc = book.contents ? (book.contents.length > 30 ? book.contents.substring(0, 30) + '...' : book.contents) : (book.authors.join(', ') || '');
                return `
                <div class="hero-tab-card" onclick="showDetail(decodeURIComponent('${escapeBookData(book)}'))">
                    <div class="hero-tab-card-img">
                        <img src="${getThumb(book)}" alt="${book.title}" loading="lazy" onerror="this.onerror=null;this.src='img/36_1.jpg'">
                    </div>
                    <div class="hero-tab-card-info">
                        <h3>${title}</h3>
                        <p class="desc">${desc}</p>
                    </div>
                </div>
            `}).join('')}
        </div>
    `).join('');

    updateHeroTabSlider();
}

function slideHeroTab(direction) {
    const track = document.getElementById('heroTabBooks');
    if (!track) return;
    const totalPages = track.querySelectorAll('.hero-tab-page').length;
    if (totalPages === 0) return;

    heroTabPage += direction;
    if (heroTabPage < 0) heroTabPage = totalPages - 1;
    if (heroTabPage >= totalPages) heroTabPage = 0;

    updateHeroTabSlider();
}

function updateHeroTabSlider() {
    const track = document.getElementById('heroTabBooks');
    if (!track) return;
    const totalPages = track.querySelectorAll('.hero-tab-page').length;
    const total = totalPages || 1;
    track.style.transform = `translateX(-${heroTabPage * 100}%)`;

    const indicator = document.getElementById('heroPageIndicator');
    if (indicator) {
        indicator.textContent = `${heroTabPage + 1}/${total}`;
    }
}

// ===== 독자 북펀드 상세 이동 =====
function goBookfundDetail(title, author, publisher, thumbnail) {
    const book = {
        title: title,
        authors: [author],
        publisher: publisher,
        thumbnail: thumbnail,
        datetime: '2026-03-01T00:00:00.000+09:00',
        price: 16000,
        sale_price: 14400,
        contents: '독자 북펀드 선정 도서입니다. 독자들의 후원으로 출간된 특별한 책을 만나보세요.',
        isbn: ''
    };
    localStorage.setItem('bookondo_detail', JSON.stringify(book));
    window.open('detail.html', '_self');
}

// ===== 독자 북펀드 슬라이더 =====
let bookfundPage = 0;
const BOOKFUND_TOTAL = 3;

function slideBookfund(direction) {
    bookfundPage += direction;
    if (bookfundPage < 0) bookfundPage = BOOKFUND_TOTAL - 1;
    if (bookfundPage >= BOOKFUND_TOTAL) bookfundPage = 0;

    const track = document.getElementById('bookfundTrack');
    track.style.transform = `translateX(-${bookfundPage * 100}%)`;
    document.getElementById('bookfundPage').textContent = `${bookfundPage + 1} / ${BOOKFUND_TOTAL}`;
}

// ===== 카드뉴스 슬라이더 =====
let cardnewsPage = 0;
const CARDNEWS_TOTAL = 3;

function slideCardnews(direction) {
    cardnewsPage += direction;
    if (cardnewsPage < 0) cardnewsPage = CARDNEWS_TOTAL - 1;
    if (cardnewsPage >= CARDNEWS_TOTAL) cardnewsPage = 0;

    document.getElementById('cardnewsTrack').style.transform = `translateX(-${cardnewsPage * 100}%)`;
    document.querySelector('.cardnews-left .cardnews-pager').textContent = `${cardnewsPage + 1} / ${CARDNEWS_TOTAL}`;
}

// ===== 채널책온도 슬라이더 =====
let channelPage = 0;
const CHANNEL_TOTAL = 2;

function slideChannel(direction) {
    channelPage += direction;
    if (channelPage < 0) channelPage = CHANNEL_TOTAL - 1;
    if (channelPage >= CHANNEL_TOTAL) channelPage = 0;

    document.getElementById('channelTrack').style.transform = `translateX(-${channelPage * 100}%)`;
    document.querySelector('.cardnews-channel .cardnews-pager').textContent = `${channelPage + 1} / ${CHANNEL_TOTAL}`;
}

// ===== 사락 슬라이더 =====
let sarakPage = 0;
const SARAK_TOTAL = 2;

function slideSarak(direction) {
    sarakPage += direction;
    if (sarakPage < 0) sarakPage = SARAK_TOTAL - 1;
    if (sarakPage >= SARAK_TOTAL) sarakPage = 0;

    document.getElementById('sarakTrack').style.transform = `translateX(-${sarakPage * 100}%)`;
    // 사락 dot 업데이트
    document.querySelectorAll('.sarak-dot').forEach((dot, i) => {
        dot.classList.toggle('active', i === sarakPage);
    });
    document.querySelector('.cardnews-sarak .cardnews-pager').textContent = `${sarakPage + 1} / ${SARAK_TOTAL}`;
}

// ===== 섹션 2: 베스트셀러 TOP 10 =====
async function loadBestsellers() {
    const container = document.getElementById('bestsellerList');
    container.innerHTML = '<div class="loading">베스트셀러를 불러오는 중</div>';

    const books = await searchBooks('베스트셀러 소설', 10);
    if (books.length === 0) {
        container.innerHTML = '<p style="text-align:center;padding:40px;color:var(--text-lighter)">책을 불러올 수 없습니다.</p>';
        return;
    }

    container.innerHTML = books.map((book, i) => `
        <div class="best-item" onclick="showDetail(decodeURIComponent('${escapeBookData(book)}'))">
            <span class="best-rank">${i + 1}</span>
            <img src="${getThumb(book)}" alt="${book.title}" loading="lazy" onerror="this.src='https://via.placeholder.com/56x80/F0EBE3/8B6F5E?text=No'">
            <div class="best-info">
                <h4>${book.title}</h4>
                <p class="author">${book.authors.join(', ') || '저자 미상'}</p>
                <p class="price">${formatPrice(book.sale_price || book.price)}</p>
            </div>
        </div>
    `).join('');
}

// ===== 섹션 3: 카테고리별 탭 =====
const categoryKeywords = {
    novel: '한국 소설 베스트',
    essay: '에세이 추천',
    selfhelp: '자기계발 베스트',
    humanities: '인문학 추천 도서',
    poetry: '시집 추천'
};

async function loadCategoryBooks(category) {
    const container = document.getElementById('categoryBooks');
    container.innerHTML = '<div class="loading">책을 불러오는 중</div>';

    const keyword = categoryKeywords[category] || '추천 도서';
    const books = await searchBooks(keyword, 10);

    container.innerHTML = books.map(book => createBookCard(book)).join('');
}

function setupTabs() {
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', function () {
            document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            loadCategoryBooks(this.dataset.tab);
        });
    });
}

// ===== 섹션 4: 마음 온도별 추천 =====
async function loadMoodBooks(mood, element) {
    document.querySelectorAll('.mood-card').forEach(card => card.classList.remove('active'));
    element.classList.add('active');

    const container = document.getElementById('moodBooks');
    container.innerHTML = '<div class="loading">마음에 맞는 책을 찾는 중</div>';

    const moodKeywords = {
        '위로': '위로가 되는 책 에세이',
        '모험': '모험 판타지 소설',
        '힐링': '힐링 에세이 추천',
        '철학': '철학 사색 인문'
    };

    const keyword = moodKeywords[mood] || mood;
    const books = await searchBooks(keyword, 5);

    container.innerHTML = books.map(book => createBookCard(book)).join('');
}

// ===== 섹션 5: 화제의 책 =====
async function loadTopicBooks() {
    const container = document.getElementById('topicBooks');
    container.innerHTML = '<div class="loading">화제의 책을 불러오는 중</div>';

    const books = await searchBooks('화제의 책 2026', 6);

    container.innerHTML = books.map(book => `
        <div class="topic-card" onclick="showDetail(decodeURIComponent('${escapeBookData(book)}'))">
            <img src="${getThumb(book)}" alt="${book.title}" loading="lazy" onerror="this.src='https://via.placeholder.com/80x115/F0EBE3/8B6F5E?text=No'">
            <div class="topic-card-info">
                <h3>${book.title}</h3>
                <p class="author">${book.authors.join(', ') || '저자 미상'}</p>
                <p class="desc">${book.contents || '설명이 없습니다.'}</p>
            </div>
        </div>
    `).join('');
}

// ===== 섹션 6: 이달의 추천 =====
let monthlyIndex = 0;

async function loadMonthlyBooks() {
    const container = document.getElementById('monthlySlider');
    container.innerHTML = '<div class="loading">이달의 추천을 불러오는 중</div>';

    const books = await searchBooks('2026년 신간 추천', 10);

    container.innerHTML = books.map(book => createBookCard(book)).join('');
}

function slideMonthly(direction) {
    const track = document.getElementById('monthlySlider');
    const cardWidth = 232;
    const maxScroll = track.scrollWidth - track.parentElement.clientWidth;

    monthlyIndex += direction;
    const offset = monthlyIndex * cardWidth;

    if (offset < 0) monthlyIndex = 0;
    else if (offset > maxScroll) monthlyIndex = Math.floor(maxScroll / cardWidth);

    track.style.transform = `translateX(-${monthlyIndex * cardWidth}px)`;
}

// ===== 공통 북카드 생성 =====
function createBookCard(book) {
    return `
        <div class="book-card" onclick="showDetail(decodeURIComponent('${escapeBookData(book)}'))">
            <div class="book-card-img">
                <img src="${getThumb(book)}" alt="${book.title}" loading="lazy" onerror="this.src='https://via.placeholder.com/120x170/F0EBE3/8B6F5E?text=No+Image'">
            </div>
            <div class="book-card-info">
                <h3>${book.title}</h3>
                <p class="author">${book.authors.join(', ') || '저자 미상'}</p>
                <p class="price">${formatPrice(book.sale_price || book.price)}</p>
            </div>
        </div>
    `;
}

// ===== 검색 기능 =====
function setupSearch() {
    const input = document.getElementById('searchInput');
    const btn = document.getElementById('searchBtn');

    btn.addEventListener('click', doSearch);
    input.addEventListener('keypress', function (e) {
        if (e.key === 'Enter') doSearch();
    });
}

async function doSearch() {
    const query = document.getElementById('searchInput').value.trim();
    if (!query) return;

    const modal = document.getElementById('searchModal');
    const results = document.getElementById('searchResults');

    modal.classList.add('show');
    results.innerHTML = '<div class="loading">검색 중</div>';

    const books = await searchBooks(query, 20);

    if (books.length === 0) {
        results.innerHTML = `
            <p style="text-align:center; padding:60px 20px; color:var(--text-lighter);">
                <i class="fa-regular fa-face-frown" style="font-size:40px;display:block;margin-bottom:16px;"></i>
                검색 결과가 없습니다.
            </p>`;
        return;
    }

    results.innerHTML = books.map(book => `
        <div class="search-result-item" onclick="showDetail(decodeURIComponent('${escapeBookData(book)}'))">
            <img src="${getThumb(book)}" alt="${book.title}" loading="lazy" onerror="this.src='https://via.placeholder.com/80x115/F0EBE3/8B6F5E?text=No'">
            <div class="search-result-info">
                <h3>${book.title}</h3>
                <p class="author"><i class="fa-solid fa-pen-nib" style="margin-right:4px;font-size:11px;color:var(--point)"></i>${book.authors.join(', ') || '저자 미상'}</p>
                <p class="publisher">${book.publisher || ''} ${book.datetime ? '| ' + book.datetime.substring(0, 10) : ''}</p>
                <p class="desc">${book.contents || ''}</p>
                <p class="price">${formatPrice(book.sale_price || book.price)}</p>
            </div>
        </div>
    `).join('');
}

function closeModal() {
    document.getElementById('searchModal').classList.remove('show');
}

// ===== 책 상세 페이지 이동 =====
function showDetail(bookData) {
    let book;
    if (typeof bookData === 'string') {
        book = JSON.parse(bookData);
    } else {
        book = bookData;
    }
    localStorage.setItem('bookondo_detail', JSON.stringify(book));
    window.open('detail.html', '_self');
}

function closeDetailModal() {
    const modal = document.getElementById('bookDetailModal');
    if (modal) modal.classList.remove('show');
}

// 모달 바깥 클릭 닫기
document.addEventListener('click', function (e) {
    if (e.target.classList.contains('search-modal')) closeModal();
    if (e.target.classList.contains('book-detail-modal')) closeDetailModal();
});

// ESC 키로 모달 닫기
document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
        closeModal();
        closeDetailModal();
    }
});

// ===== 네비게이션 카테고리 검색 =====
function setupNavLinks() {
    document.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', function (e) {
            e.preventDefault();
            document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
            this.classList.add('active');

            const category = this.dataset.category;
            if (category === 'all') {
                window.scrollTo({ top: 0, behavior: 'smooth' });
                return;
            }

            document.getElementById('searchInput').value = category;
            doSearch();
        });
    });
}

// ===== 스크롤 탑 버튼 =====
function setupScrollTop() {
    const btn = document.getElementById('scrollTopBtn');
    window.addEventListener('scroll', function () {
        if (window.scrollY > 400) {
            btn.classList.add('show');
        } else {
            btn.classList.remove('show');
        }
    });
}
