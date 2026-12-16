$(function(){

	$(".scroll-top").click(function(){
		$('html, body').stop().animate({scrollTop:0}, 'slow');
	});

	$(".scroll-move").click(function(){
		$('html, body').stop().animate({scrollTop:$(this.hash).offset().top}, 'slow');
	});

	// 스크롤 처리
	$(window).scroll(function() {
		var _topGnb = parseInt($("#gnb").height())+30;

		var _top = $(this).scrollTop();

		if(_top > _topGnb) {			
			if(!$("#gnb").hasClass('fix')) { $("#gnb").addClass('fix'); }
		} else {
			$("#gnb").removeClass('fix');
		}

	});
});