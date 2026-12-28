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

    if (window.Swiper) {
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

        $('.myEquipSwiper').each(function () {
            new Swiper(this, {
                loop: true,
                speed: reduceMotion ? 0 : 500,
                autoplay: reduceMotion ? false : { delay: 4000, disableOnInteraction: false },
                navigation: {
                    prevEl: this.querySelector('.swiper-button-prev'),
                    nextEl: this.querySelector('.swiper-button-next')
                },
                a11y: { prevSlideMessage: '이전 사진', nextSlideMessage: '다음 사진' }
            });
        });
    }

    if (window.AOS) {
        AOS.init({ easing: 'ease-in-out-sine', duration: 800, once: true });
    }
});


$(startHeroTyping);
