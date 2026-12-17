/* 초이스스키샵 개선판 5차 — 단계형 견적(날짜·인원 → 사람별 렌탈 → 총액 → 예약 정보)
 * 렌탈 단가와 정가는 실제 셀프견적 계산기(kgrc.co.kr/selfcalc)와 같다(2026-12-17 확인).
 * 리프트권 판매가는 셀프견적, 정가는 매장 PC 메인의 리프트 요금표 이미지 기준.
 * 미리보기라 예약 신청 내용은 어디에도 보내지 않고 완료 화면만 보여 준다.
 */
(function () {
    // 렌탈 1인 요금: 판매가(price)와 정가(list). 주중·주말 같다.
    var RENT = {
        gear: { name: '장비', price: 15000, list: 20000 },
        wear: { name: '고급의류', price: 15000, list: 30000 },
        premium: { name: '프리미엄의류', price: 20000, list: 40000 },
        helmet: { name: '헬멧+고글', price: 10000, list: 15000 },
        goggle: { name: '고글', price: 10000, list: 10000 },
        guard: { name: '보호대', price: 5000, list: 5000 }
    };
    // 리프트권 1인 요금 [주중, 주말]
    var LIFT = {
        3: { adult: [46000, 56000], child: [37000, 45000], adultList: [63000, 77000], childList: [50000, 61000] },
        4: { adult: [53000, 64000], child: [42000, 50000], adultList: [73000, 87000], childList: [58000, 69000] },
        6: { adult: [61000, 71000], child: [48000, 56000], adultList: [83000, 97000], childList: [66000, 77000] }
    };
    var PACKAGES = [
        { value: 'full', name: '풀세트', price: 40000 },
        { value: 'gear', name: '장비만', price: 15000 },
        { value: 'wear', name: '의류만', price: 15000 },
        { value: 'none', name: '렌탈 없음', price: 0 }
    ];
    var MAX_PEOPLE = 10;
    var WEEKDAY_NAMES = ['일', '월', '화', '수', '목', '금', '토'];
    var state = { day: 0, hours: 6, people: [], bookingOpen: false, booked: false, total: 0 };

    var startForm = document.getElementById('start-form');
    var dateInput = document.getElementById('visit-date');
    var dayHint = document.getElementById('day-hint');
    var startLift = document.getElementById('start-lift');
    var peopleList = document.getElementById('people-list');
    var peopleEmpty = document.getElementById('people-empty');
    var addPerson = document.getElementById('add-person');
    var recapDate = document.getElementById('recap-date');
    var dayButtons = document.querySelectorAll('[data-day]');
    var hourButtons = document.querySelectorAll('[data-hours]');
    var progressItems = document.querySelectorAll('#progress li');
    var summaryMeta = document.getElementById('summary-meta');
    var summaryLines = document.getElementById('summary-lines');
    var summaryList = document.getElementById('summary-list');
    var summarySave = document.getElementById('summary-save');
    var summaryTotal = document.getElementById('summary-total');
    var openBooking = document.getElementById('open-booking');
    var bottomMain = document.getElementById('bottom-main');
    var booking = document.getElementById('booking');
    var bookingDate = document.getElementById('booking-date');
    var bookingError = document.getElementById('booking-error');
    var bookingDone = document.getElementById('booking-done');

    function won(amount) {
        return amount.toLocaleString('ko-KR') + '원';
    }

    function formatDate(value) {
        var date = new Date(value + 'T00:00:00');
        return (date.getMonth() + 1) + '월 ' + date.getDate() + '일 (' + WEEKDAY_NAMES[date.getDay()] + ')';
    }

    function newPerson(age) {
        return { age: age, pkg: 'full', premium: false, helmet: false, goggle: false, guard: false, lift: state.hours > 0 };
    }

    // 한 사람이 고른 품목을 [이름, 판매가, 정가] 목록으로 바꾼다. 셀프견적과 같은 품목 단위로 더한다.
    function itemsOf(person) {
        var items = [];
        var clothing = person.premium ? RENT.premium : RENT.wear;
        if (person.pkg === 'full' || person.pkg === 'gear') items.push(RENT.gear);
        if (person.pkg === 'full' || person.pkg === 'wear') items.push(clothing);
        if (person.pkg === 'full' || person.helmet) items.push(RENT.helmet);
        if (person.pkg !== 'full' && person.goggle) items.push(RENT.goggle);
        if (person.guard) items.push(RENT.guard);
        if (person.lift && state.hours > 0) {
            var lift = LIFT[state.hours];
            items.push({ name: '리프트권 ' + state.hours + '시간', price: lift[person.age][state.day], list: lift[person.age + 'List'][state.day] });
        }
        return items;
    }

    function totalsOf(person) {
        return itemsOf(person).reduce(function (sum, item) {
            return { price: sum.price + item.price, list: sum.list + item.list };
        }, { price: 0, list: 0 });
    }

    function describe(person) {
        var parts = [];
        var pkg = PACKAGES.filter(function (option) { return option.value === person.pkg; })[0];
        if (person.pkg !== 'none') parts.push(pkg.name + (person.premium && person.pkg !== 'gear' ? '(프리미엄 의류)' : ''));
        if (person.pkg !== 'full' && person.helmet) parts.push('헬멧+고글');
        if (person.pkg !== 'full' && person.goggle) parts.push('고글');
        if (person.guard) parts.push('보호대');
        if (person.lift && state.hours > 0) parts.push('리프트권 ' + state.hours + '시간');
        return parts.length ? parts.join(' · ') : '고른 품목 없음';
    }

    function ageName(person) {
        return person.age === 'adult' ? '대인' : '소인';
    }

    function chip(index, value, label, pressed) {
        return '<button type="button" class="chip" data-act="opt" data-index="' + index + '" data-value="' + value + '" aria-pressed="' + pressed + '">' + label + '</button>';
    }

    function personHtml(person, index) {
        var number = index + 1;
        var totals = totalsOf(person);
        var packages = PACKAGES.map(function (option) {
            return '<button type="button" data-act="pkg" data-index="' + index + '" data-value="' + option.value + '" aria-pressed="' + (person.pkg === option.value) + '"><b>' + option.name + '</b><span>' + won(option.price) + '</span></button>';
        }).join('');
        var chips = [];
        if (person.pkg === 'full' || person.pkg === 'wear') chips.push(chip(index, 'premium', '프리미엄 의류로 +5,000원', person.premium));
        if (person.pkg !== 'full') chips.push(chip(index, 'helmet', '헬멧+고글 10,000원', person.helmet));
        if (person.pkg !== 'full') chips.push(chip(index, 'goggle', '고글만 10,000원', person.goggle));
        chips.push(chip(index, 'guard', '보호대 5,000원', person.guard));
        if (state.hours > 0) chips.push(chip(index, 'lift', '리프트권 ' + state.hours + '시간 ' + won(LIFT[state.hours][person.age][state.day]), person.lift));
        return '<article class="person" data-index="' + index + '">' +
            '<header class="person-head">' +
                '<span class="person-no num">' + number + '</span>' +
                '<div class="seg seg-sm" role="group" aria-label="' + number + '번 손님 구분">' +
                    '<button type="button" data-act="age" data-index="' + index + '" data-value="adult" aria-pressed="' + (person.age === 'adult') + '">대인</button>' +
                    '<button type="button" data-act="age" data-index="' + index + '" data-value="child" aria-pressed="' + (person.age === 'child') + '">소인</button>' +
                '</div>' +
                '<p class="person-sub">' + (totals.list > totals.price ? '<s class="num">' + won(totals.list) + '</s>' : '') + '<b class="num">' + won(totals.price) + '</b></p>' +
                '<button type="button" class="person-del" data-act="remove" data-index="' + index + '" aria-label="' + number + '번 손님 빼기">×</button>' +
            '</header>' +
            '<div class="pkg" role="group" aria-label="' + number + '번 손님 렌탈 구성">' + packages + '</div>' +
            '<div class="opts" role="group" aria-label="' + number + '번 손님 추가 품목">' + chips.join('') + '</div>' +
        '</article>';
    }

    function renderPeople() {
        // 다시 그린 뒤에도 키보드 위치가 유지되도록 누르고 있던 버튼을 기억한다.
        var active = document.activeElement;
        var focusKey = active && active.closest && active.closest('#people-list') ? [active.getAttribute('data-act'), active.getAttribute('data-index'), active.getAttribute('data-value')] : null;
        peopleList.innerHTML = state.people.map(personHtml).join('');
        peopleEmpty.hidden = state.people.length > 0;
        addPerson.hidden = state.people.length >= MAX_PEOPLE;
        addPerson.textContent = state.people.length ? '+ 한 명 더 담기' : '+ 직접 한 명씩 담기';
        if (focusKey) {
            var selector = '[data-act="' + focusKey[0] + '"][data-index="' + focusKey[1] + '"]' + (focusKey[2] ? '[data-value="' + focusKey[2] + '"]' : '');
            var again = peopleList.querySelector(selector);
            if (again) again.focus();
        }
    }

    function renderSummary() {
        var total = 0;
        var listTotal = 0;
        summaryLines.innerHTML = '';
        state.people.forEach(function (person, index) {
            var totals = totalsOf(person);
            total += totals.price;
            listTotal += totals.list;
            var item = document.createElement('li');
            var label = document.createElement('span');
            var who = document.createElement('b');
            var what = document.createElement('small');
            var amount = document.createElement('b');
            who.textContent = (index + 1) + '번 ' + ageName(person);
            what.textContent = describe(person);
            amount.className = 'num';
            amount.textContent = totals.price.toLocaleString('ko-KR');
            label.appendChild(who);
            label.appendChild(what);
            item.appendChild(label);
            item.appendChild(amount);
            summaryLines.appendChild(item);
        });
        if (state.people.length === 0) {
            summaryLines.innerHTML = '<li class="summary-empty">사람을 담으면 여기에 금액이 쌓입니다.</li>';
        }
        state.total = total;
        summaryMeta.textContent = (state.day ? '주말' : '주중') + ' 요금' + (dateInput.value ? ' · ' + formatDate(dateInput.value) : '');
        summaryList.textContent = won(listTotal);
        summarySave.textContent = won(listTotal - total);
        summaryTotal.textContent = won(total);
        document.getElementById('summary-list-row').hidden = listTotal <= total;
        document.getElementById('summary-save-row').hidden = listTotal <= total;
        openBooking.disabled = total === 0;
        bottomMain.textContent = total > 0 ? won(total) + ' · 예약하기' : '40,000원 풀세트 예약';
    }

    function renderRecap() {
        recapDate.textContent = dateInput.value ? formatDate(dateInput.value) : '날짜를 아직 고르지 않았어요';
        bookingDate.textContent = dateInput.value ? formatDate(dateInput.value) + ' · ' + (state.day ? '주말' : '주중') + ' 요금' : '날짜를 골라 주세요';
        dayButtons.forEach(function (button) { button.setAttribute('aria-pressed', String(Number(button.getAttribute('data-day')) === state.day)); });
        hourButtons.forEach(function (button) { button.setAttribute('aria-pressed', String(Number(button.getAttribute('data-hours')) === state.hours)); });
        startLift.value = String(state.hours);
    }

    // 진행 표시: 앞 단계부터 끝난 단계는 done, 처음으로 남은 단계는 current
    function renderProgress() {
        var done = [state.people.length > 0, state.total > 0, state.bookingOpen || state.booked, state.booked];
        var currentFound = false;
        progressItems.forEach(function (item, index) {
            var stepState = done[index] ? 'done' : (currentFound ? '' : 'current');
            if (!done[index]) currentFound = true;
            item.setAttribute('data-state', stepState);
            if (stepState === 'current') item.setAttribute('aria-current', 'step'); else item.removeAttribute('aria-current');
        });
    }

    function render() {
        renderRecap();
        renderPeople();
        renderSummary();
        renderProgress();
    }

    // 1단계: 날짜·인원
    function localToday() {
        var now = new Date();
        return now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0');
    }
    dateInput.min = localToday();
    dateInput.addEventListener('change', function () {
        if (!dateInput.value) return;
        var weekday = new Date(dateInput.value + 'T00:00:00').getDay();
        state.day = weekday === 0 || weekday === 6 ? 1 : 0;
        dayHint.textContent = formatDate(dateInput.value) + ' · ' + (state.day ? '주말' : '주중') + ' 요금 (공휴일은 아래에서 주말 선택)';
        render();
    });
    startLift.addEventListener('change', function () {
        state.hours = Number(startLift.value);
        render();
    });
    startForm.addEventListener('click', function (event) {
        var button = event.target.closest('[data-count]');
        if (!button) return;
        var input = document.getElementById(button.getAttribute('data-count'));
        var next = (parseInt(input.value, 10) || 0) + Number(button.getAttribute('data-step'));
        input.value = Math.max(0, Math.min(next, MAX_PEOPLE));
    });
    startForm.addEventListener('submit', function (event) {
        event.preventDefault();
        var adults = Math.max(0, parseInt(document.getElementById('start-adult').value, 10) || 0);
        var children = Math.max(0, parseInt(document.getElementById('start-child').value, 10) || 0);
        if (adults + children === 0) adults = 1;
        state.hours = Number(startLift.value);
        state.people = [];
        for (var a = 0; a < adults && state.people.length < MAX_PEOPLE; a++) state.people.push(newPerson('adult'));
        for (var c = 0; c < children && state.people.length < MAX_PEOPLE; c++) state.people.push(newPerson('child'));
        render();
        document.getElementById('quote').scrollIntoView({ block: 'start' });
        document.getElementById('book-title').focus({ preventScroll: true });
    });

    // 2단계: 요금 구분·리프트 시간(1단계 값을 여기서 바꿀 수 있음)과 사람별 렌탈
    dayButtons.forEach(function (button) {
        button.addEventListener('click', function () { state.day = Number(button.getAttribute('data-day')); render(); });
    });
    hourButtons.forEach(function (button) {
        button.addEventListener('click', function () {
            var hadNoLift = state.hours === 0;
            state.hours = Number(button.getAttribute('data-hours'));
            // 리프트권 없음에서 시간을 고르면 모두에게 리프트권을 담는다.
            if (hadNoLift && state.hours > 0) state.people.forEach(function (person) { person.lift = true; });
            render();
        });
    });
    addPerson.addEventListener('click', function () {
        if (state.people.length >= MAX_PEOPLE) return;
        state.people.push(newPerson('adult'));
        render();
        var cards = peopleList.querySelectorAll('.person');
        cards[cards.length - 1].querySelector('[data-act="pkg"]').focus();
    });
    peopleList.addEventListener('click', function (event) {
        var button = event.target.closest('[data-act]');
        if (!button) return;
        var index = Number(button.getAttribute('data-index'));
        var person = state.people[index];
        var value = button.getAttribute('data-value');
        var act = button.getAttribute('data-act');
        if (act === 'remove') {
            state.people.splice(index, 1);
        } else if (act === 'age') {
            person.age = value;
        } else if (act === 'pkg') {
            person.pkg = value;
            if (value === 'full') { person.helmet = false; person.goggle = false; }
            if (value === 'gear' || value === 'none') person.premium = false;
        } else if (act === 'opt') {
            person[value] = !person[value];
            // 헬멧+고글과 고글만은 함께 고를 수 없다.
            if (value === 'helmet' && person.helmet) person.goggle = false;
            if (value === 'goggle' && person.goggle) person.helmet = false;
        }
        render();
    });

    // 4단계: 예약 정보
    function showBooking() {
        state.bookingOpen = true;
        booking.hidden = false;
        bookingDone.hidden = true;
        renderProgress();
        booking.scrollIntoView({ block: 'start' });
        document.getElementById('booking-name').focus({ preventScroll: true });
    }
    openBooking.addEventListener('click', showBooking);
    bottomMain.addEventListener('click', function (event) {
        if (state.total === 0) return;
        event.preventDefault();
        showBooking();
    });
    document.getElementById('booking-edit').addEventListener('click', showBooking);

    var timeSelect = document.getElementById('booking-time');
    for (var hour = 7; hour <= 21; hour++) {
        var option = document.createElement('option');
        option.value = option.textContent = String(hour).padStart(2, '0') + ':00';
        timeSelect.appendChild(option);
    }

    var phoneInput = document.getElementById('booking-phone');
    phoneInput.addEventListener('input', function () {
        var digits = phoneInput.value.replace(/\D/g, '').slice(0, 11);
        var middleLength = digits.length === 10 ? 3 : 4;
        var parts = [digits.slice(0, 3), digits.slice(3, 3 + middleLength), digits.slice(3 + middleLength)];
        phoneInput.value = parts.filter(Boolean).join('-');
    });

    var account = document.getElementById('account');
    var naverPay = document.getElementById('naver-pay');
    booking.addEventListener('change', function (event) {
        if (event.target.name !== 'pay') return;
        account.hidden = event.target.value !== '계좌 예약';
        naverPay.hidden = event.target.value !== 'N페이 예약';
    });
    // 빈 칸 안내는 다시 입력을 시작하면 지운다.
    booking.addEventListener('input', function () { bookingError.textContent = ''; });

    booking.addEventListener('submit', function (event) {
        event.preventDefault();
        var data = new FormData(booking);
        var name = String(data.get('name') || '').trim();
        var phoneDigits = String(data.get('phone') || '').replace(/\D/g, '');
        var memo = String(data.get('memo') || '').trim();
        var problems = [
            [!dateInput.value, '맨 위 1단계에서 이용 날짜를 골라 주세요.', dateInput],
            [state.total === 0, '2단계에서 한 명 이상 담아 주세요.', addPerson],
            [!name, '예약자 이름을 적어 주세요.', document.getElementById('booking-name')],
            [!/^01\d{8,9}$/.test(phoneDigits), '연락처를 010-0000-0000 형식으로 적어 주세요.', phoneInput],
            [!data.get('time'), '방문 예정 시간을 골라 주세요.', timeSelect],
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
            ['구성', state.people.map(function (person, index) { return (index + 1) + '번 ' + ageName(person) + ' ' + describe(person); }).join(' / ')],
            ['예상 금액', won(state.total)],
            ['예약자', name],
            ['연락처', phoneInput.value],
            ['방문 시간', data.get('time')],
            ['결제', data.get('pay')]
        ];
        if (memo) result.push(['요청 사항', memo]);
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
        document.getElementById('done-account').hidden = data.get('pay') !== '계좌 예약';
        document.getElementById('done-naver').hidden = data.get('pay') !== 'N페이 예약';
        state.booked = true;
        booking.hidden = true;
        bookingDone.hidden = false;
        renderProgress();
        bookingDone.scrollIntoView({ block: 'start' });
        bookingDone.focus({ preventScroll: true });
    });

    render();
})();
