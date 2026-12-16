function fnMove(seq){

	var offset = $(seq).offset();
	var moveTop = offset.top - 100;
	$('html, body').animate({scrollTop : (moveTop)}, 400);
}

jQuery(document).ready(function ($) {

	/* 타이핑 인터렉션 */
	let i = 0;
	let j = 0;

	const textArray = [
		"초이스스키샵의 올시즌 목표는?",
		"무주에서 가장 가성비 좋은",
		"스키샵으로 소문나는 것!!",
	],
		speed = 100,
		removeSpeed = 30,
		target = document.getElementById("typing");

	function txtnum() {
		j == textArray.length - 1 ? (j = 0) : j++;
	}

	function type() {
		i < textArray[j].length
			? ((target.innerHTML += textArray[j].charAt(i)),
				i++,
				setTimeout(type, speed))
			: setTimeout(remove, 600);
	}

	function remove() {
		0 <= i
			? ((target.innerHTML = target.innerHTML.slice(0, i)),
				i--,
				setTimeout(remove, removeSpeed))
			: (type(), txtnum());
	}
	
	

	$('.bxslider').bxSlider({
		auto: true,
		mode: 'fade',
		controls:false,
		speed: 1500
	});
	
	
	$('.mainEqSlider ul').bxSlider({
		controls: true,    // 이전 다음 버튼 노출 여부
		pager: false,
		auto: true,
	});
		

	//type();
});