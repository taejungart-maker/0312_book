const API_KEY = '42ae2746e096a2584995ad432c431b9a';
const API_URL = 'https://dapi.kakao.com/v3/search/book';

// 카테고리 설정
const CATEGORIES = {
    event: {
        title: '이벤트',
        desc: '책온도에서 준비한 특별한 이벤트를 만나보세요',
        icon: 'fa-solid fa-gift',
        color: '#e74c3c',
        featured: '봄 신간',
        all: '이벤트 도서'
    },
    travel: {
        title: '여행지감',
        desc: '떠나고 싶은 곳, 책으로 먼저 만나보세요',
        icon: 'fa-solid fa-plane',
        color: '#3498db',
        featured: '여행 에세이',
        all: '세계 여행'
    },
    study: {
        title: '참고서',
        desc: '학습에 꼭 필요한 참고서를 만나보세요',
        icon: 'fa-solid fa-book',
        color: '#27ae60',
        featured: '수능 참고서',
        all: '중고등 참고서'
    },
    idol: {
        title: '아이돌',
        desc: '좋아하는 아이돌의 포토북과 에세이',
        icon: 'fa-solid fa-star',
        color: '#f39c12',
        featured: 'K-POP 포토북',
        all: '아이돌 화보'
    },
    author: {
        title: '작가전',
        desc: '주목할 작가들의 작품을 모았습니다',
        icon: 'fa-solid fa-pen-fancy',
        color: '#8e44ad',
        featured: '한강 소설',
        all: '무라카미 하루키'
    }
};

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

// 페이지 로드
document.addEventListener('DOMContentLoaded', function () {
    const params = new URLSearchParams(window.location.search);
    const type = params.get('type') || 'event';
    const cat = CATEGORIES[type] || CATEGORIES.event;

    // 페이지 타이틀
    document.title = `책온도 - ${cat.title}`;

    // 브레드크럼
    document.getElementById('catBreadcrumb').textContent = cat.title;

    // 배너
    document.getElementById('catTitle').textContent = cat.title;
    document.getElementById('catDesc').textContent = cat.desc;
    document.getElementById('catIcon').className = cat.icon + ' cat-banner-icon';
    document.getElementById('catBanner').style.background = `linear-gradient(135deg, ${cat.color}22 0%, ${cat.color}08 100%)`;
    document.getElementById('catBanner').style.borderLeft = `4px solid ${cat.color}`;

    // 도서 로드
    loadFeatured(cat);
    loadAllBooks(cat);
    setupSearch();
    setupScrollTop();
});

async function loadFeatured(cat) {
    const container = document.getElementById('catFeatured');
    const books = await searchBooks(cat.featured, 8);

    if (books.length === 0) {
        container.innerHTML = '<p style="color:#999;padding:20px">추천 도서를 불러올 수 없습니다.</p>';
        return;
    }

    container.innerHTML = books.map(book => `
        <div class="cat-book-card" onclick="showDetail(decodeURIComponent('${escapeBookData(book)}'))">
            <div class="cat-book-img">
                <img src="${getThumb(book)}" alt="${book.title}" onerror="this.onerror=null;this.src='img/36_1.jpg'">
            </div>
            <div class="cat-book-info">
                <h3>${book.title.length > 20 ? book.title.substring(0, 20) + '...' : book.title}</h3>
                <p class="cat-book-author">${book.authors.join(', ') || '저자 미상'}</p>
                <span class="cat-book-price">${formatPrice(book.sale_price || book.price)}</span>
            </div>
        </div>
    `).join('');
}

async function loadAllBooks(cat) {
    const container = document.getElementById('catAllBooks');
    const books = await searchBooks(cat.all, 20);

    if (books.length === 0) {
        container.innerHTML = '<p style="color:#999;padding:20px">도서를 불러올 수 없습니다.</p>';
        return;
    }

    container.innerHTML = books.map((book, i) => `
        <div class="cat-list-item" onclick="showDetail(decodeURIComponent('${escapeBookData(book)}'))">
            <span class="cat-list-rank">${i + 1}</span>
            <img src="${getThumb(book)}" alt="${book.title}" onerror="this.onerror=null;this.src='img/36_1.jpg'">
            <div class="cat-list-info">
                <h3>${book.title}</h3>
                <p class="cat-list-author">${book.authors.join(', ') || '저자 미상'} | ${book.publisher || ''}</p>
                <p class="cat-list-desc">${book.contents ? book.contents.substring(0, 80) + '...' : ''}</p>
                <div class="cat-list-bottom">
                    <span class="cat-list-price">${formatPrice(book.sale_price || book.price)}</span>
                    ${book.price && book.sale_price && book.sale_price < book.price ?
                        `<span class="cat-list-discount">${Math.round((1 - book.sale_price / book.price) * 100)}%</span>` : ''}
                </div>
            </div>
        </div>
    `).join('');
}

function setupSearch() {
    const input = document.getElementById('searchInput');
    const btn = document.getElementById('searchBtn');
    if (!input || !btn) return;

    btn.addEventListener('click', doSearch);
    input.addEventListener('keypress', function (e) {
        if (e.key === 'Enter') doSearch();
    });
}

function doSearch() {
    const query = document.getElementById('searchInput').value.trim();
    if (!query) return;
    localStorage.setItem('bookondo_search', query);
    location.href = 'index.html';
}

function setupScrollTop() {
    const btn = document.getElementById('scrollTopBtn');
    if (!btn) return;
    window.addEventListener('scroll', function () {
        btn.classList.add(window.scrollY > 400 ? 'show' : '');
        btn.classList.remove(window.scrollY <= 400 ? 'show' : '');
    });
}
