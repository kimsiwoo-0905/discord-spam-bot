// index.js

const { Client, GatewayIntentBits, Partials } = require("discord.js");

// 🔑 디스코드 봇 토큰은 환경변수(TOKEN)에서 읽어옴
//   - 로컬에서는:  set TOKEN=여기_토큰 && node index.js
//   - Railway에서는: Variables에 TOKEN 추가
const TOKEN = process.env.TOKEN;

// 🔒 도배 명령을 사용할 수 있는 유저 ID 목록
//   - 디스코드에서 개발자 모드 켜고, 내 프로필 우클릭 → "ID 복사" 해서 넣기
const ALLOWED_USERS = [
  "1340579141770285118",
  "1418826793627947038"
];

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.DirectMessages,
    GatewayIntentBits.MessageContent,
  ],
  partials: [Partials.Channel],
});

const PREFIX = "!";

// 유저별 도배 상태 (중지 기능용)
const runningMap = new Map(); // key: userId, value: { stop: boolean }

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

client.once("ready", () => {
  console.log(`✅ 로그인됨: ${client.user.tag}`);
});

client.on("messageCreate", async (message) => {
  // 봇이 보낸 메시지는 무시
  if (message.author.bot) return;

  // 접두사로 시작 안 하면 무시
  if (!message.content.startsWith(PREFIX)) return;

  const args = message.content.slice(PREFIX.length).trim().split(/\s+/);
  const command = args.shift();

  const userId = message.author.id;

  // 🔒 도배 관련 명령은 허용된 유저만
  if (!ALLOWED_USERS.includes(userId)) {
    return; // 권한 없으면 조용히 무시
  }

  // ─────────────────────────
  // 1) !도배
  // ─────────────────────────
  if (command === "도배") {
    // 형식: !도배 횟수 내용
    if (args.length < 2) return;

    let count = parseInt(args[0], 10);
    if (isNaN(count)) return;

    // 1~10 회 제한
    if (count < 1) count = 1;
    if (count > 50) count = 50;

    const text = args.slice(1).join(" ");
    if (!text) return;

    // 이 유저의 상태 가져오기 / 없으면 생성
    let state = runningMap.get(userId);
    if (!state) {
      state = { stop: false };
      runningMap.set(userId, state);
    } else {
      state.stop = false; // 새 도배 시작할 때 중지 플래그 초기화
    }

    // 실제 도배 루프
    for (let i = 0; i < count; i++) {
      if (state.stop) break;     // 중지 요청 들어오면 멈춤
      if (!message.channel) break;

      await message.channel.send(text);
      await sleep(300);          // 0.3초 간격
    }

    state.stop = false; // 깔끔하게 정리 (필수는 아님)
    return;
  }

  // ─────────────────────────
  // 2) !도배중지
  // ─────────────────────────
  if (command === "도배중지") {
    const state = runningMap.get(userId);
    if (state) {
      state.stop = true; // 현재 진행 중인 도배 루프 멈추게 함
    }
    // 안내문 없이 조용히
    return;
  }
});

// ✅ TOKEN 없으면 바로 에러 내고 종료 (디버깅용)
if (!TOKEN) {
  console.error("❌ TOKEN 환경변수가 설정되지 않았습니다.");
  process.exit(1);
}

client.login(TOKEN);