function fnMove(seq){

	var offset = $(seq).offset();
	var moveTop = offset.top - 100;
	$('html, body').animate({scrollTop : (moveTop)}, 400);
}

// 배너의 두 문구를 순서대로 입력하고 지우며 반복한다.
function startHeroTyping() {
    const target = document.getElementById('typing');
    if (!target || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) {
        return;
    }

    const messages = [target.textContent, target.getAttribute('data-next-text')];
    let messageIndex = 0;
    let length = 0;
    let deleting = false;

    // 줄바꿈 문자를 포함한 현재 문구를 한 글자씩 표시한다.
    function updateText() {
        const message = messages[messageIndex];
        target.textContent = message.slice(0, length);

        if (!deleting && length === message.length) {
            deleting = true;
            setTimeout(updateText, 600);
            return;
        }

        if (deleting && length === 0) {
            deleting = false;
            messageIndex = (messageIndex + 1) % messages.length;
        }

        length += deleting ? -1 : 1;
        setTimeout(updateText, deleting ? 30 : 100);
    }

    updateText();
}

$(function () {
    var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reduceMotion && $.fn.counterUp && $.fn.waypoint) {
        $('#sky_stats .counter').counterUp({ time: 800, delay: 10 });
    }

    if (!window.Swiper) return;

    new Swiper('#section01 .hero-swiper', {
        loop: true,
        effect: 'fade',
        fadeEffect: { crossFade: true },
        speed: reduceMotion ? 0 : 1500,
        autoplay: reduceMotion ? false : { delay: 2500, disableOnInteraction: false },
        pagination: {
            el: '#section01 .swiper-pagination',
            type: 'fraction',
            formatFractionCurrent: function (number) { return String(number).padStart(2, '0'); },
            formatFractionTotal: function (number) { return String(number).padStart(2, '0'); }
        }
    });

    // 장비, 의류, 안전장비, 강습 사진 슬라이더
    $('.myEquipSwiper').each(function () {
        var $this = $(this);
        var nextBtn = $this.find('.equip-next').get(0);
        var prevBtn = $this.find('.equip-prev').get(0);

        new Swiper(this, {
            loop: true,
            autoplay: {
                delay: 2500,
                disableOnInteraction: false
            },
            speed: 800,
            slidesPerView: 1,
            spaceBetween: 10,
            navigation: {
                nextEl: nextBtn,
                prevEl: prevBtn
            }
        });
    });
});

$(startHeroTyping);
