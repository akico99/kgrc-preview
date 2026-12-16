/* 초이스스키샵 개선판 — 머리글, 휴대폰 메뉴, 의류 사진 넘기기 */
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

    // 의류 사진: 화살표를 누르면 사진 한 장 너비만큼 넘긴다(손가락으로 밀어도 넘어감).
    var lookRow = document.getElementById('look-row');
    document.querySelectorAll('[data-look]').forEach(function (button) {
        button.addEventListener('click', function () {
            var step = lookRow.firstElementChild.getBoundingClientRect().width + 18;
            lookRow.scrollBy({ left: step * Number(button.getAttribute('data-look')), behavior: 'smooth' });
        });
    });
})();
