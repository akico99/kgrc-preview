/* 초이스스키샵 개선판 — 머리글, 휴대폰 메뉴, 첫 화면 사진 전환, 사진 슬라이드 */
(function () {
    // 머리글: 조금 내려가면 기존 사이트처럼 검게 바꾼다.
    var header = document.getElementById('hd');
    function updateHeader() {
        header.classList.toggle('is-scrolled', window.scrollY > 40);
    }
    window.addEventListener('scroll', updateHeader, { passive: true });
    updateHeader();

    // 휴대폰 메뉴
    var menuButton = document.getElementById('menu-btn');
    var menu = document.getElementById('gnb');
    function setMenu(open) {
        menu.classList.toggle('is-open', open);
        menuButton.setAttribute('aria-expanded', String(open));
    }
    menuButton.addEventListener('click', function () {
        setMenu(!menu.classList.contains('is-open'));
    });
    menu.addEventListener('click', function (event) {
        if (event.target.closest('a')) setMenu(false);
    });

    // 첫 화면 사진: 페이지를 다 불러온 뒤 나머지 사진을 받고, 다 받은 사진만 5초마다 바꿔 보여 준다.
    var slides = document.querySelectorAll('.hero-slide');
    var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.addEventListener('load', function () {
        if (reduceMotion) return;
        slides.forEach(function (slide) {
            var source = slide.querySelector('source[data-srcset]');
            var image = slide.querySelector('img[data-src]');
            if (source) source.srcset = source.getAttribute('data-srcset');
            if (image) image.src = image.getAttribute('data-src');
        });
        var current = 0;
        setInterval(function () {
            var next = (current + 1) % slides.length;
            var nextImage = slides[next].querySelector('img');
            if (!nextImage.complete || nextImage.naturalWidth === 0) return;
            slides[current].classList.remove('is-on');
            slides[next].classList.add('is-on');
            current = next;
        }, 5000);
    });

    // 장비·의류·헬멧 사진: 화살표로 한 장씩 넘기고, 끝에서는 처음으로 돌아간다. 손가락으로 밀어도 넘어간다.
    document.querySelectorAll('.slider').forEach(function (slider) {
        var track = slider.querySelector('.slider-track');
        var count = track.children.length;
        slider.querySelectorAll('.slider-btn').forEach(function (button) {
            button.addEventListener('click', function () {
                var step = button.classList.contains('next') ? 1 : -1;
                var index = Math.round(track.scrollLeft / track.clientWidth);
                var target = (index + step + count) % count;
                track.scrollTo({ left: target * track.clientWidth, behavior: 'smooth' });
            });
        });
    });
})();
