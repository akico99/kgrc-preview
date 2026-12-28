// 초이스 new2: 휴대폰 메뉴 닫기와 셀프견적 계산
(function () {
	// 휴대폰 메뉴에서 항목을 누르면 메뉴를 닫는다.
	var mobileMenu = document.getElementById('mnav');
	mobileMenu.addEventListener('click', function (event) {
		if (event.target.closest('a') && mobileMenu.hidePopover) mobileMenu.hidePopover();
	});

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
			select.add(new Option(count === 0 ? unit + ' 인원' : unit + ' ' + count + '명', String(count)));
		}
	});

	function people(name) {
		return Number(form.elements[name].value) || 0;
	}
	function won(value) {
		return value.toLocaleString('ko-KR');
	}
	function updateEstimate() {
		var liftPrice = LIFT_PRICES[form.elements.day.value][form.elements.liftType.value] || [0, 0];
		var total = liftPrice[0] * people('liftAdult') + liftPrice[1] * people('liftChild');
		Object.keys(ITEM_PRICES).forEach(function (name) { total += ITEM_PRICES[name] * people(name); });
		var other = total + (OTHER_SHOP_WEAR.wear1 - ITEM_PRICES.wear1) * people('wear1') + (OTHER_SHOP_WEAR.wear2 - ITEM_PRICES.wear2) * people('wear2');
		form.querySelector('[data-out="total"]').textContent = won(total);
		form.querySelector('[data-out="other"]').textContent = won(other);
		form.querySelector('[data-out="save"]').textContent = won(other - total);
	}
	form.addEventListener('change', updateEstimate);
	updateEstimate();
})();

