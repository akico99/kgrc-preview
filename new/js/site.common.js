$(function() {
	$(".cs_date").datepicker({ changeMonth: true, changeYear: true, dateFormat: "yy-mm-dd", showButtonPanel: true, yearRange: "c-99:c+99", minDate: "+1d" });
});


function fcounsel_submit(f)
{
	if (!f.agree.checked) {
		alert("개인정보처리방침안내의 내용에 동의하셔야 신청 하실 수 있습니다.");
		f.agree.focus();
		return false;
	}

	if(confirm("위와 같이 신청하시겠습니까?")){
		//document.getElementById("btn_submit").disabled = "disabled";
		return true;
	}else return false;
}