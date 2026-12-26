/* 초이스스키샵 개선판 — 품목별 요금 계산과 예약 신청(스카이 개선판 quote.js를 옮겨 씀)
 * 단가는 실제 셀프견적 계산기(kgrc.co.kr/selfcalc)와 같다(2026-12-26 확인). 장비·의류·안전장비·리프트권은 1인당, 강습은 강사 1명당.
 * 렌탈은 주중·주말 가격이 같고 리프트권만 달라진다. 리프트 정가는 매장 리프트 가격표 기준.
 * 미리보기라 예약 신청 내용은 어디에도 보내지 않는다.
 */
(function () {
    // 리프트권 1인 요금 [주중, 주말]
    var LIFT = {
        3: { adult: [46000, 56000], child: [37000, 45000], adultList: [63000, 77000], childList: [50000, 61000] },
        4: { adult: [53000, 64000], child: [42000, 50000], adultList: [73000, 87000], childList: [58000, 69000] },
        6: { adult: [61000, 71000], child: [48000, 56000], adultList: [83000, 97000], childList: [66000, 77000] }
    };
    var WEEKDAY_NAMES = ['일', '월', '화', '수', '목', '금', '토'];
    var EMPTY_TEXT = '품목을 고르면 여기에 더해집니다.';
    var state = { day: 0, hours: 6, total: 0, lines: [] };

    var quoteForm = document.getElementById('quote-form');
    var rows = quoteForm.querySelectorAll('[data-row]');
    var dayButtons = quoteForm.querySelectorAll('[data-day]');
    var hourButtons = quoteForm.querySelectorAll('[data-hours]');
    var dateInput = document.getElementById('visit-date');
    var dayHint = document.getElementById('day-hint');
    var summaryMeta = document.getElementById('summary-meta');
    var summaryLines = document.getElementById('summary-lines');
    var summaryTotal = document.getElementById('summary-total');
    var summarySave = document.getElementById('summary-save');
    var openBooking = document.getElementById('open-booking');
    var bottomMain = document.getElementById('bottom-main');
    var booking = document.getElementById('booking');
    var bookingError = document.getElementById('booking-error');
    var bookingDone = document.getElementById('booking-done');

    function won(amount) {
        return amount.toLocaleString('ko-KR') + '원';
    }

    function unitPrice(row) {
        var lift = row.getAttribute('data-lift');
        if (lift) return LIFT[state.hours][lift][state.day];
        return Number(row.getAttribute(state.day ? 'data-weekend' : 'data-weekday'));
    }

    function listPrice(row) {
        var lift = row.getAttribute('data-lift');
        if (lift) return LIFT[state.hours][lift + 'List'][state.day];
        return unitPrice(row);
    }

    function countOf(row) {
        var input = row.querySelector('input');
        var value = parseInt(input.value, 10);
        if (isNaN(value) || value < 0) return 0;
        return Math.min(value, Number(input.max));
    }

    function formatDate(value) {
        var date = new Date(value + 'T00:00:00');
        return (date.getMonth() + 1) + '월 ' + date.getDate() + '일 (' + WEEKDAY_NAMES[date.getDay()] + ')';
    }

    function render() {
        var total = 0;
        var listTotal = 0;
        var lines = [];
        rows.forEach(function (row) {
            var count = countOf(row);
            var price = unitPrice(row);
            row.querySelector('[data-price-label]').textContent = (row.getAttribute('data-unit') || '1인당') + ' ' + won(price);
            var listLabel = row.querySelector('[data-list-label]');
            if (listLabel) listLabel.textContent = won(listPrice(row));
            row.classList.toggle('is-active', count > 0);
            if (count === 0) return;
            var name = row.getAttribute('data-name');
            if (row.getAttribute('data-lift')) name += ' ' + state.hours + '시간';
            lines.push({ name: name, count: count, amount: count * price });
            total += count * price;
            listTotal += count * listPrice(row);
        });
        state.total = total;
        state.lines = lines;

        summaryMeta.textContent = (state.day ? '주말' : '주중') + ' 요금' + (dateInput.value ? ' · ' + formatDate(dateInput.value) : '');
        summaryLines.innerHTML = '';
        if (lines.length === 0) {
            var empty = document.createElement('li');
            empty.className = 'summary-empty';
            empty.textContent = EMPTY_TEXT;
            summaryLines.appendChild(empty);
        }
        lines.forEach(function (line) {
            var item = document.createElement('li');
            var name = document.createElement('span');
            var amount = document.createElement('span');
            name.textContent = line.name + ' × ' + line.count;
            amount.textContent = won(line.amount);
            item.appendChild(name);
            item.appendChild(amount);
            summaryLines.appendChild(item);
        });
        summaryTotal.textContent = won(total);
        summarySave.hidden = listTotal <= total;
        summarySave.textContent = '리프트권 정가보다 ' + won(listTotal - total) + ' 저렴합니다';
        openBooking.disabled = total === 0;
        bottomMain.textContent = total > 0 ? won(total) + ' · 예약 신청' : '요금 계산·예약';
    }

    function setPressed(buttons, attribute, value) {
        buttons.forEach(function (button) {
            button.setAttribute('aria-pressed', String(button.getAttribute(attribute) === String(value)));
        });
    }

    function setDay(day) {
        state.day = day;
        setPressed(dayButtons, 'data-day', day);
        render();
    }

    function localToday() {
        var now = new Date();
        return now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0');
    }

    dateInput.min = localToday();
    dateInput.addEventListener('change', function () {
        if (!dateInput.value) return;
        var weekday = new Date(dateInput.value + 'T00:00:00').getDay();
        var weekend = weekday === 0 || weekday === 6 ? 1 : 0;
        dayHint.textContent = formatDate(dateInput.value) + ' · ' + (weekend ? '주말' : '주중') + ' 요금이 적용됩니다. 공휴일이면 주말을 눌러 주세요.';
        setDay(weekend);
    });
    dayButtons.forEach(function (button) {
        button.addEventListener('click', function () { setDay(Number(button.getAttribute('data-day'))); });
    });
    hourButtons.forEach(function (button) {
        button.addEventListener('click', function () {
            state.hours = Number(button.getAttribute('data-hours'));
            setPressed(hourButtons, 'data-hours', state.hours);
            render();
        });
    });
    quoteForm.addEventListener('click', function (event) {
        var button = event.target.closest('[data-step]');
        if (!button) return;
        var input = button.parentNode.querySelector('input');
        var next = (parseInt(input.value, 10) || 0) + Number(button.getAttribute('data-step'));
        input.value = Math.max(0, Math.min(next, Number(input.max)));
        render();
    });
    quoteForm.addEventListener('input', render);
    quoteForm.addEventListener('submit', function (event) { event.preventDefault(); });

    render();

    // 예약 신청
    var nameInput = document.getElementById('booking-name');
    var phoneInput = document.getElementById('booking-phone');
    var timeSelect = document.getElementById('booking-time');
    var account = document.getElementById('account');
    var naverPay = document.getElementById('naver-pay');

    function showBooking() {
        booking.hidden = false;
        bookingDone.hidden = true;
        booking.scrollIntoView({ block: 'start' });
        nameInput.focus({ preventScroll: true });
    }
    openBooking.addEventListener('click', showBooking);
    bottomMain.addEventListener('click', function (event) {
        if (state.total === 0) return;
        event.preventDefault();
        showBooking();
    });

    for (var hour = 8; hour <= 22; hour++) {
        var option = document.createElement('option');
        option.value = option.textContent = String(hour).padStart(2, '0') + ':00';
        timeSelect.appendChild(option);
    }

    phoneInput.addEventListener('input', function () {
        var digits = phoneInput.value.replace(/\D/g, '').slice(0, 11);
        var middleLength = digits.length === 10 ? 3 : 4;
        var parts = [digits.slice(0, 3), digits.slice(3, 3 + middleLength), digits.slice(3 + middleLength)];
        phoneInput.value = parts.filter(Boolean).join('-');
    });

    booking.addEventListener('change', function (event) {
        if (event.target.name !== 'pay') return;
        account.hidden = event.target.value !== '계좌이체';
        naverPay.hidden = event.target.value !== '네이버페이';
    });

    booking.addEventListener('submit', function (event) {
        event.preventDefault();
        var data = new FormData(booking);
        var name = String(data.get('name') || '').trim();
        var phoneDigits = String(data.get('phone') || '').replace(/\D/g, '');
        var problems = [
            [!dateInput.value, '이용 날짜를 골라 주세요.', dateInput],
            [state.total === 0, '품목을 하나 이상 골라 주세요.', quoteForm.querySelector('.stepper button')],
            [!name, '예약자 이름을 적어 주세요.', nameInput],
            [!/^01\d{8,9}$/.test(phoneDigits), '연락처를 010-0000-0000 형식으로 적어 주세요.', phoneInput],
            [!data.get('time'), '매장 방문 시간을 골라 주세요.', timeSelect],
            [!data.get('pay'), '결제 방법을 골라 주세요.', booking.querySelector('input[name="pay"]')]
        ].filter(function (problem) { return problem[0]; });
        if (problems.length > 0) {
            bookingError.textContent = problems[0][1];
            problems[0][2].focus();
            return;
        }
        bookingError.textContent = '';

        var result = [
            ['이용일', formatDate(dateInput.value) + ' · ' + (state.day ? '주말' : '주중') + ' 요금'],
            ['구성', state.lines.map(function (line) { return line.name + ' ' + line.count; }).join(', ')],
            ['예상 금액', won(state.total)],
            ['예약자', name],
            ['연락처', phoneInput.value],
            ['방문 시간', data.get('time')],
            ['결제', data.get('pay')]
        ];
        var list = document.getElementById('booking-result');
        list.innerHTML = '';
        result.forEach(function (pair) {
            var term = document.createElement('dt');
            var detail = document.createElement('dd');
            term.textContent = pair[0];
            detail.textContent = pair[1];
            list.appendChild(term);
            list.appendChild(detail);
        });
        booking.hidden = true;
        bookingDone.hidden = false;
        bookingDone.focus();
    });
})();
