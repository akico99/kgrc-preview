/* 초이스스키샵 개선판 — 첫 화면 사진 전환, 렌탈 의류 사진 움직임, 후기 넘기기 */
(function () {
    var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // 첫 화면 사진 2~4번은 페이지를 다 받은 뒤에 불러와 첫 화면 표시를 늦추지 않는다. 모두 받으면 사진 전환을 시작한다.
    window.addEventListener('load', function () {
        var heroPhoto = document.querySelector('.hero-photo');
        var laterPhotos = heroPhoto.querySelectorAll('img[data-src]');
        var remaining = laterPhotos.length;
        laterPhotos.forEach(function (photo) {
            photo.addEventListener('load', function () {
                remaining--;
                if (remaining === 0) heroPhoto.classList.add('is-rotating');
            });
            photo.src = photo.getAttribute('data-src');
        });
    });

    // 렌탈 의류 사진: 화면에 들어올 때 하나씩 또렷해지고, 스크롤하면 짝수 번째 열(태블릿은 가운데 열)이 조금 더 빨리 올라간다.
    var grid = document.querySelector('.look-grid');
    if (grid && 'IntersectionObserver' in window && !reduceMotion) {
        grid.classList.add('is-animated');
        var observer = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (!entry.isIntersecting) return;
                entry.target.classList.add('is-in');
                observer.unobserve(entry.target);
            });
        }, { rootMargin: '0px 0px -8% 0px' });
        grid.querySelectorAll('li').forEach(function (item) { observer.observe(item); });

        var waiting = false;
        var updateShift = function () {
            waiting = false;
            var box = grid.getBoundingClientRect();
            // 사진 묶음이 화면 아래에서 들어와(0) 위로 다 나갈 때(1)까지의 진행 정도
            var progress = Math.min(1, Math.max(0, (window.innerHeight - box.top) / (window.innerHeight + box.height)));
            grid.style.setProperty('--look-shift', ((0.5 - progress) * 120).toFixed(1) + 'px');
        };
        window.addEventListener('scroll', function () {
            if (waiting) return;
            waiting = true;
            requestAnimationFrame(updateShift);
        }, { passive: true });
        updateShift();
    }

    // 고객 후기: 화살표를 누르면 카드 한 장 너비만큼 넘긴다(손가락으로 밀어도 넘어감).
    document.querySelectorAll('[data-slide]').forEach(function (button) {
        button.addEventListener('click', function () {
            var row = document.getElementById(button.getAttribute('data-slide'));
            var gap = parseFloat(getComputedStyle(row).columnGap) || 0;
            var step = row.firstElementChild.getBoundingClientRect().width + gap;
            row.scrollBy({ left: step * Number(button.getAttribute('data-dir')), behavior: 'smooth' });
        });
    });
})();
