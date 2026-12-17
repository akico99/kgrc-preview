/* 초이스스키샵 개선판 — 머리글, 휴대폰 메뉴, 사진·후기 넘기기 */
(function () {
    // 머리글: 조금 내려가면 아래 경계선을 보여 준다.
    var header = document.getElementById('hd');
    function updateHeader() {
        header.classList.toggle('is-scrolled', window.scrollY > 8);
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

    // 의류 사진·고객 후기: 화살표를 누르면 카드 한 장 너비만큼 넘긴다(손가락으로 밀어도 넘어감).
    document.querySelectorAll('[data-slide]').forEach(function (button) {
        button.addEventListener('click', function () {
            var row = document.getElementById(button.getAttribute('data-slide'));
            var gap = parseFloat(getComputedStyle(row).columnGap) || 0;
            var step = row.firstElementChild.getBoundingClientRect().width + gap;
            row.scrollBy({ left: step * Number(button.getAttribute('data-dir')), behavior: 'smooth' });
        });
    });
})();
