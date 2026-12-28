// 초이스 개선판 15차 화면 동작: 메뉴, 사진 넘기기, 처음 보일 때 올라오는 효과, 셀프견적
(function () {
	var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

	// 첫 화면 문구 세 개를 한 글자씩 입력하고 지우며 반복한다(예전 초이스 메인과 같은 속도).
	var typing = document.getElementById('typing');
	if (typing && !reduceMotion) {
		var messages = typing.getAttribute('data-texts').split('|');
		var messageIndex = 0;
		var length = 0;
		var deleting = false;
		function updateTyping() {
			var message = messages[messageIndex];
			typing.textContent = message.slice(0, length);
			if (!deleting && length === message.length) {
				deleting = true;
				window.setTimeout(updateTyping, 1400);
				return;
			}
			if (deleting && length === 0) {
				deleting = false;
				messageIndex = (messageIndex + 1) % messages.length;
			}
			length += deleting ? -1 : 1;
			window.setTimeout(updateTyping, deleting ? 30 : 100);
		}
		updateTyping();
	}

	// 휴대폰 메뉴 열고 닫기
	var menuButton = document.querySelector('.hd_menu');
	var menu = document.getElementById('gnb');
	menuButton.addEventListener('click', function () {
		var open = menu.classList.toggle('is-open');
		menuButton.setAttribute('aria-expanded', String(open));
	});
	menu.addEventListener('click', function (event) {
		if (event.target.closest('a')) {
			menu.classList.remove('is-open');
			menuButton.setAttribute('aria-expanded', 'false');
		}
	});

	// 장비·안전장비·강습 사진은 화면 가까이 왔을 때 받는다. 의류 모델컷은 loading="lazy"로 보이는 장과 앞뒤 장만 받는다.
	function loadPhotos(box) {
		box.querySelectorAll('img[data-src]').forEach(function (img) {
			img.src = img.getAttribute('data-src');
			img.removeAttribute('data-src');
		});
	}
	var photoBoxes = document.querySelectorAll('.prod-swiper');
	if ('IntersectionObserver' in window) {
		var photoObserver = new IntersectionObserver(function (entries) {
			entries.forEach(function (entry) {
				if (!entry.isIntersecting) return;
				loadPhotos(entry.target);
				photoObserver.unobserve(entry.target);
			});
		}, { rootMargin: '600px 0px' });
		photoBoxes.forEach(function (box) { photoObserver.observe(box); });
	} else {
		photoBoxes.forEach(loadPhotos);
	}

	// 처음 보일 때 아래에서 올라오는 효과. 화면 아래 끝보다 위로 올라온 블록은 모두 보이게 한다(빠르게 지나친 블록도 포함).
	var hiddenItems = Array.prototype.slice.call(document.querySelectorAll('.reveal'));
	var revealQueued = false;
	function revealPassedItems() {
		revealQueued = false;
		var limit = window.innerHeight * 0.92;
		hiddenItems = hiddenItems.filter(function (item) {
			if (reduceMotion || item.getBoundingClientRect().top < limit) {
				item.classList.add('is-in');
				return false;
			}
			return true;
		});
		if (!hiddenItems.length) window.removeEventListener('scroll', queueReveal);
	}
	function queueReveal() {
		if (revealQueued) return;
		revealQueued = true;
		window.setTimeout(revealPassedItems, 60);
	}
	window.addEventListener('scroll', queueReveal, { passive: true });
	window.addEventListener('resize', queueReveal);
	revealPassedItems();

	// 사진 넘기기
	if (window.Swiper) {
		new Swiper('.hero-swiper', {
			loop: true,
			effect: 'fade',
			fadeEffect: { crossFade: true },
			speed: reduceMotion ? 0 : 1200,
			autoplay: reduceMotion ? false : { delay: 3500, disableOnInteraction: false },
			navigation: { prevEl: '.hero_prev', nextEl: '.hero_next' },
			pagination: {
				el: '.hero_count',
				type: 'fraction',
				formatFractionCurrent: function (number) { return String(number).padStart(2, '0'); },
				formatFractionTotal: function (number) { return String(number).padStart(2, '0'); }
			}
		});

		photoBoxes.forEach(function (box) {
			var chips = box.parentNode.querySelectorAll('.chips button');
			var isWear = box.classList.contains('wear-swiper');
			// 색상 버튼은 그 옷의 첫 사진 번호(data-slide)를 갖고 있어, 지금 사진보다 앞에서 시작하는 마지막 버튼을 켠다.
			function activeChipIndex(realIndex) {
				var found = 0;
				chips.forEach(function (chip, index) {
					if (Number(chip.getAttribute('data-slide')) <= realIndex) found = index;
				});
				return found;
			}
			var slider = new Swiper(box, {
				loop: true,
				slidesPerView: isWear ? 1.6 : 1,
				spaceBetween: isWear ? 8 : 0,
				breakpoints: isWear ? { 600: { slidesPerView: 2, spaceBetween: 10 } } : {},
				lazyPreloadPrevNext: 2,
				speed: reduceMotion ? 0 : 600,
				autoplay: reduceMotion ? false : { delay: 3500, disableOnInteraction: false },
				navigation: { prevEl: box.querySelector('.prod_prev'), nextEl: box.querySelector('.prod_next') },
				on: {
					realIndexChange: function (swiper) {
						var active = activeChipIndex(swiper.realIndex);
						chips.forEach(function (chip, index) { chip.classList.toggle('is-on', index === active); });
					}
				}
			});
			chips.forEach(function (chip) {
				chip.addEventListener('click', function () { slider.slideToLoop(Number(chip.getAttribute('data-slide'))); });
			});
			if (chips.length) chips[0].classList.add('is-on');
		});
	}

	// 셀프견적: 초이스 공식 셀프견적(kgrc.co.kr/selfcalc)과 같은 단가
	var LIFT_PRICES = {
		weekday: { 3: [46000, 37000], 4: [53000, 42000], 6: [61000, 48000] },
		weekend: { 3: [56000, 45000], 4: [64000, 50000], 6: [71000, 56000] }
	};
	var ITEM_PRICES = { equip: 20000, wear1: 20000, wear2: 20000, visor: 15000, guard: 5000 };
	// 공식 셀프견적이 일반 스키샵 금액으로 보여주는 의류 가격(고급 30,000원, 프리미엄 40,000원)
	var OTHER_SHOP_WEAR = { wear1: 30000, wear2: 40000 };

	var form = document.getElementById('calc_form');
	form.querySelectorAll('select[data-unit]').forEach(function (select) {
		var unit = select.getAttribute('data-unit');
		for (var count = 0; count <= 10; count++) {
			select.add(new Option(count === 0 ? unit + ' 인원 선택' : unit + ' ' + count + '명', String(count)));
		}
	});

	function number(name) {
		return Number(form.elements[name].value) || 0;
	}
	function won(value) {
		return value.toLocaleString('ko-KR');
	}
	function updateEstimate() {
		var day = form.elements.day.value;
		var liftPrice = LIFT_PRICES[day][form.elements.liftType.value] || [0, 0];
		var total = liftPrice[0] * number('liftAdult') + liftPrice[1] * number('liftChild');
		Object.keys(ITEM_PRICES).forEach(function (name) { total += ITEM_PRICES[name] * number(name); });
		var other = total + (OTHER_SHOP_WEAR.wear1 - ITEM_PRICES.wear1) * number('wear1') + (OTHER_SHOP_WEAR.wear2 - ITEM_PRICES.wear2) * number('wear2');
		form.querySelector('[data-out="total"]').textContent = won(total);
		form.querySelector('[data-out="other"]').textContent = won(other);
		form.querySelector('[data-out="save"]').textContent = won(other - total);
	}
	form.addEventListener('change', updateEstimate);
	updateEstimate();
})();

