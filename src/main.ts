import { TELEGRAM_BOT_TOKEN, ALLOWED_USER_IDS, ACCOUNTS, IS_MULTI_ACCOUNT } from "./config";
import { initDb } from "./db";
import { createBot } from "./bot";
import { restoreSchedules, setDailyScheduleCallback, setScheduleCallback } from "./scheduler";

initDb();

const bot = createBot(TELEGRAM_BOT_TOKEN);

// Successful automated warmups are routine, so they only go to the log; the
// chat hears about failures alone. Failures are logged too, so they stay
// visible when Telegram itself is unreachable.
function reportWarmup(kind: string, account: string, id: number, success: boolean, error?: string): void {
  const tag = IS_MULTI_ACCOUNT ? `[${account}] ` : "";
  if (success) {
    console.log(`${tag}${kind} warmup succeeded (ID ${id})`);
    return;
  }

  const message = `${tag}${kind} warmup failed (ID ${id}): ${error}`;
  console.error(message);
  // Telegram can be unreachable; an unhandled rejection here would be noisy.
  bot.sendMessage(ALLOWED_USER_IDS[0], message).catch((err) => {
    console.error("Failed to send failure notification:", err.message);
  });
}

setScheduleCallback((schedule, success, error) => {
  reportWarmup("Scheduled", schedule.account, schedule.id, success, error);
});

setDailyScheduleCallback((schedule, success, error) => {
  reportWarmup("Daily", schedule.account, schedule.id, success, error);
});

restoreSchedules();

console.log(
  IS_MULTI_ACCOUNT
    ? `Bot started with ${ACCOUNTS.length} accounts: ${ACCOUNTS.map((a) => a.name).join(", ")}`
    : "Bot started"
);
