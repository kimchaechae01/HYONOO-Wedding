// 청첩장 설정 — 이 파일만 고치면 돼요. (자세한 방법은 「설정 안내.md」)
window.WEDDING = {
  // 예식 시각 (D-day 계산용)
  date: "2027-01-16T11:00:00+09:00",

  // 서사 정류장(인도 · 스리랑카 · 뉴욕)을 무엇으로 보여 줄지
  //   "photo" — 보내 준 사진 / "drawn" — 우표 · 별밤 그림
  // 주소 끝에 ?story=drawn 을 붙이면 저장하지 않고 다른 쪽을 미리 볼 수 있어요.
  story: "photo",

  // 구글 시트 연결 주소: Apps Script를 "웹 앱"으로 배포한 뒤 받은 주소를 붙여 넣어요.
  // 비워 두면 참석 의사·방명록 폼이 "준비 중" 안내를 보여 줘요.
  endpoint: "https://script.google.com/macros/s/AKfycbybKHeEfWrnfxWRTQN7BZ6FjZqzBt8XycCb2x6SDSMERgT5UEuZeBnhnXQXQG5Na7qAqQ/exec",

  // 카카오페이 송금 링크 — 계좌 주인이 카카오페이에서 직접 만든 링크 (https://qr.kakaopay.com/...)
  // 링크가 있는 분만 버튼이 나타나요.
  kakaoPay: {
    groom: "https://qr.kakaopay.com/Ej7lecz90",
    groomFather: "https://qr.kakaopay.com/FVTOCfT0R",
    groomMother: "https://qr.kakaopay.com/FeBT9YOdl",
    bride: "https://qr.kakaopay.com/Ej8oJbkUm",
    brideFather: "",
    brideMother: "",
  },

  // 토스 송금 링크 — 계좌 주인이 토스에서 만든 토스아이디 링크 (https://toss.me/...)
  toss: {
    groom: "",
    groomFather: "",
    groomMother: "",
    bride: "",
    brideFather: "",
    brideMother: "",
  },

  // true로 바꾸면, 위 토스 링크가 없는 분도 계좌번호로 토스 송금 화면을 여는 버튼이 생겨요.
  // 토스가 공개한 방식이 아니라서 실제 폰(토스 앱 설치)에서 꼭 시험해 보고 켜 주세요.
  tossFromAccount: false,
};
