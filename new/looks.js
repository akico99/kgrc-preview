/* 초이스스키샵 개선판 — 렌탈 의류 사진(.look-grid)의 움직임(스카이 개선판 looks.js와 같음)
 * 사진이 화면에 들어올 때 하나씩 또렷해지고, 스크롤하면 짝수 번째 열(태블릿은 가운데 열)이 조금 더 빨리 올라간다.
 * 열마다 움직이는 정도(--look-speed)는 style.css에서 정한다. '동작 줄이기' 설정이면 움직이지 않는다.
 */
(function () {
    var grid = document.querySelector('.look-grid');
    if (!grid || !('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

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
    function updateShift() {
        waiting = false;
        var box = grid.getBoundingClientRect();
        // 사진 묶음이 화면 아래에서 들어와(0) 위로 다 나갈 때(1)까지의 진행 정도
        var progress = (window.innerHeight - box.top) / (window.innerHeight + box.height);
        progress = Math.min(1, Math.max(0, progress));
        grid.style.setProperty('--look-shift', ((0.5 - progress) * 120).toFixed(1) + 'px');
    }
    window.addEventListener('scroll', function () {
        if (waiting) return;
        waiting = true;
        requestAnimationFrame(updateShift);
    }, { passive: true });
    updateShift();
})();
