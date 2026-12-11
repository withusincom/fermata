// 화면에 보이는 문구. 화면 파일에서 키로 꺼내 쓴다.
export const messages = {
  login: {
    invalidEmail: '이메일 형식을 확인해 주세요.',
    shortPassword: '비밀번호는 8자 이상이에요.',
    wrongAccount: '이메일 또는 비밀번호가 맞지 않아요.',
    failed: '잠시 후 다시 시도해 주세요.',
    welcome: (name) => `${name}님, 반가워요`,
  },
  reserve: {
    dailyLimit: '오늘은 더 예약할 수 없어요. 예약은 하루 3번까지예요.',
  },
  forgot: {
    sent: '메일을 보냈어요. 메일함을 확인해 주세요.',
  },
  me: {
    empty: '아직 예약이 없어요.',
  },
};
