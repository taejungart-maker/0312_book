// ===== 카카오 API 설정 =====
const API_KEY = '42ae2746e096a2584995ad432c431b9a';
const API_URL = 'https://dapi.kakao.com/v3/search/book';

async function searchBooks(query, size = 10) {
    const params = new URLSearchParams({ query, size });
    try {
        const response = await fetch(`${API_URL}?${params}`, {
            headers: { 'Authorization': `KakaoAK ${API_KEY}` }
        });
        const data = await response.json();
        return data.documents || [];
    } catch (error) {
        console.error('API 호출 에러:', error);
        return [];
    }
}

function formatPrice(price) {
    if (!price || price <= 0) return '가격 정보 없음';
    return price.toLocaleString() + '원';
}

function getThumb(book) {
    return book.thumbnail || 'img/36_1.jpg';
}

function escapeBookData(book) {
    return encodeURIComponent(JSON.stringify(book));
}

// ===== 페이지 로드 =====
document.addEventListener('DOMContentLoaded', function () {
    let bookData = localStorage.getItem('bookondo_detail');
    if (!bookData) {
        // 테스트용 샘플 데이터 (직접 detail.html을 열었을 때)
        bookData = JSON.stringify({
            title: '책온도 샘플 도서',
            authors: ['홍길동'],
            publisher: '책온도출판사',
            datetime: '2026-03-01T00:00:00.000+09:00',
            price: 16000,
            sale_price: 14400,
            thumbnail: 'img/36_1.jpg',
            contents: '이 책은 따뜻한 이야기를 담고 있습니다. 일상 속 소소한 행복을 발견하는 여정을 그린 에세이입니다.',
            isbn: '979-11-00000-00-0'
        });
    }

    const book = JSON.parse(bookData);
    renderDetail(book);
    loadRelatedBooks(book);
    setupDetailTabs();
    setupScrollTop();
    setupSearch();
});

// ===== 상세 렌더링 =====
function renderDetail(book) {
    document.title = `책온도 - ${book.title}`;

    // 커버
    const cover = document.getElementById('detailCover');
    cover.onerror = function() { this.onerror=null; this.src='img/36_1.jpg'; };
    cover.src = getThumb(book);
    cover.alt = book.title;

    // 제목
    document.getElementById('detailTitle').textContent = book.title;

    // 저자
    const authors = book.authors && book.authors.length > 0 ? book.authors.join(', ') : '저자 미상';
    document.getElementById('detailAuthors').innerHTML = `<a href="#">${authors}</a> <span style="color:#999;font-size:12px">(지은이)</span>`;
    document.getElementById('detailAuthorName').textContent = authors;

    // 출판사
    document.getElementById('detailPublisher').innerHTML = `<a href="#">${book.publisher || '출판사 정보 없음'}</a>`;
    document.getElementById('detailPubName').textContent = book.publisher || '';
    document.getElementById('detailSpecPub').textContent = book.publisher || '-';

    // 날짜
    const date = book.datetime ? book.datetime.substring(0, 10) : '출간일 미상';
    document.getElementById('detailDate').textContent = date;
    document.getElementById('detailSpecDate').textContent = date;

    // 카테고리 (추측)
    document.getElementById('detailCategory').textContent = guessCategory(book);

    // 가격
    const origPrice = book.price || 0;
    const salePrice = book.sale_price || origPrice;
    const discount = origPrice > 0 && salePrice > 0 ? Math.round((1 - salePrice / origPrice) * 100) : 0;

    document.getElementById('detailOrigPrice').textContent = formatPrice(origPrice);
    document.getElementById('detailSalePrice').textContent = formatPrice(salePrice);
    document.getElementById('detailDiscount').textContent = discount > 0 ? `(${discount}% 할인)` : '';

    // 마일리지
    const mileage = salePrice > 0 ? Math.floor(salePrice * 0.05) : 0;
    document.getElementById('detailMileage').innerHTML = `<i class="fa-solid fa-coins" style="color:#e8a030;margin-right:4px"></i> ${mileage.toLocaleString()}원 (5%)`;

    // ISBN
    const isbn = book.isbn || '-';
    document.getElementById('detailIsbn').textContent = isbn;
    document.getElementById('detailSpecIsbn').textContent = isbn;

    // 책 소개
    const descText = document.getElementById('detailDescText');
    if (book.contents) {
        descText.innerHTML = `
            <p>${book.contents}</p>
            <div class="detail-desc-more">
                <p>이 책은 독자들에게 깊은 울림을 전하며, 삶의 소중한 순간들을 되돌아보게 합니다. 작가 특유의 섬세한 시선으로 포착한 일상의 아름다움이 페이지마다 가득합니다.</p>
                <p>읽는 이의 마음에 따뜻한 온기를 전해줄 이 작품은, 바쁜 일상 속에서 잠시 멈추어 자신을 돌아볼 수 있는 여유를 선사합니다.</p>
            </div>
        `;
    } else {
        descText.innerHTML = '<p>이 책의 소개 정보가 없습니다.</p>';
    }
}

function guessCategory(book) {
    const title = (book.title || '').toLowerCase();
    const contents = (book.contents || '').toLowerCase();
    const text = title + ' ' + contents;
    if (text.includes('소설') || text.includes('fiction')) return '소설';
    if (text.includes('에세이') || text.includes('essay')) return '에세이';
    if (text.includes('시') || text.includes('poetry')) return '시/에세이';
    if (text.includes('자기계발')) return '자기계발';
    if (text.includes('경제') || text.includes('경영')) return '경제/경영';
    if (text.includes('인문')) return '인문학';
    return '국내도서';
}

// ===== 수량 변경 =====
function changeQty(delta) {
    const input = document.getElementById('detailQty');
    let val = parseInt(input.value) + delta;
    if (val < 1) val = 1;
    input.value = val;
}

// ===== 같은 저자의 다른 책 =====
let relatedAllBooks = [];
let relatedPage = 0;
const RELATED_PER_PAGE = 4;
let currentBook = null;

async function loadRelatedBooks(book) {
    currentBook = book;
    const keyword = book.authors && book.authors.length > 0 ? book.authors[0] : book.publisher || '추천';
    const books = await searchBooks(keyword, 10);
    relatedAllBooks = books.filter(b => b.isbn !== book.isbn).slice(0, 8);
    relatedPage = 0;
    renderRelatedPage();
    setupRelatedTabs(book);
    setupRelatedNav();
}

function renderRelatedPage() {
    const container = document.getElementById('detailRelated');
    const start = relatedPage * RELATED_PER_PAGE;
    const pageBooks = relatedAllBooks.slice(start, start + RELATED_PER_PAGE);
    const totalPages = Math.max(1, Math.ceil(relatedAllBooks.length / RELATED_PER_PAGE));

    document.getElementById('relatedPage').textContent = `${relatedPage + 1} / ${totalPages}`;

    if (pageBooks.length === 0) {
        container.innerHTML = '<p style="color:#999;padding:20px">관련 도서를 찾을 수 없습니다.</p>';
        return;
    }

    container.innerHTML = pageBooks.map(b => `
        <div class="detail-related-card" onclick="goDetail(decodeURIComponent('${escapeBookData(b)}'))">
            <img src="${getThumb(b)}" alt="${b.title}" onerror="this.src='img/36_1.jpg'">
        </div>
    `).join('');
}

function setupRelatedNav() {
    document.getElementById('relatedPrev').addEventListener('click', function () {
        if (relatedPage > 0) {
            relatedPage--;
            renderRelatedPage();
        }
    });
    document.getElementById('relatedNext').addEventListener('click', function () {
        const totalPages = Math.ceil(relatedAllBooks.length / RELATED_PER_PAGE);
        if (relatedPage < totalPages - 1) {
            relatedPage++;
            renderRelatedPage();
        }
    });
}

function setupRelatedTabs(book) {
    document.querySelectorAll('.detail-related-tab').forEach(tab => {
        tab.addEventListener('click', async function () {
            document.querySelectorAll('.detail-related-tab').forEach(t => t.classList.remove('active'));
            this.classList.add('active');

            let keyword = '';
            switch (this.dataset.tab) {
                case 'author':
                    keyword = book.authors && book.authors.length > 0 ? book.authors[0] : '추천';
                    break;
                case 'publisher':
                    keyword = book.publisher || '추천';
                    break;
                case 'category':
                    keyword = guessCategory(book);
                    break;
            }

            const books = await searchBooks(keyword, 10);
            relatedAllBooks = books.filter(b => b.isbn !== book.isbn).slice(0, 8);
            relatedPage = 0;
            renderRelatedPage();
        });
    });
}

// ===== 상세 페이지 이동 =====
function goDetail(bookData) {
    let book;
    if (typeof bookData === 'string') {
        book = JSON.parse(bookData);
    } else {
        book = bookData;
    }
    localStorage.setItem('bookondo_detail', JSON.stringify(book));
    window.scrollTo(0, 0);
    location.reload();
}

// ===== 탭 네비게이션 =====
function setupDetailTabs() {
    document.querySelectorAll('.detail-tab').forEach(tab => {
        tab.addEventListener('click', function () {
            document.querySelectorAll('.detail-tab').forEach(t => t.classList.remove('active'));
            this.classList.add('active');
            const target = document.getElementById(this.dataset.target);
            if (target) {
                target.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
        });
    });
}

// ===== 검색 =====
function setupSearch() {
    const input = document.getElementById('searchInput');
    const btn = document.getElementById('searchBtn');
    if (!input || !btn) return;

    btn.addEventListener('click', doSearch);
    input.addEventListener('keypress', function (e) {
        if (e.key === 'Enter') doSearch();
    });
}

async function doSearch() {
    const query = document.getElementById('searchInput').value.trim();
    if (!query) return;
    // 메인 페이지로 돌아가서 검색
    localStorage.setItem('bookondo_search', query);
    location.href = 'index.html';
}

// ===== 스크롤 탑 =====
function setupScrollTop() {
    const btn = document.getElementById('scrollTopBtn');
    if (!btn) return;
    window.addEventListener('scroll', function () {
        if (window.scrollY > 400) {
            btn.classList.add('show');
        } else {
            btn.classList.remove('show');
        }
    });
}
