// index.js
require('dotenv').config();
const fs = require('fs');
const TelegramBot = require('node-telegram-bot-api');

const token = process.env.BOT_TOKEN;
if (!token) {
  console.error("ERROR: BOT_TOKEN not found in .env");
  process.exit(1);
}

const bot = new TelegramBot(token, { polling: true });
console.log("✅ speedhelper_bot (Node.js) запущен...");

// --- Главное меню (ReplyKeyboard)
function mainMenuOptions() {
  return {
    reply_markup: {
      keyboard: [
        ["🧠 Анафилактический шок", "⚡ Травматический шок"],
        ["🩸 Геморрагический шок", "🔥 Ожоговый шок"],
        ["🧫 Инф.-токсич. шок", "♥️ Острая СЛН / ОДН"],
        ["📘 Скачать алгоритмы", "📞 Контакты"]
      ],
      resize_keyboard: true
    },
    parse_mode: "Markdown"
  };
}

// --- Кнопки (inline) для раздела шока
function shockInline() {
  return {
    reply_markup: {
      inline_keyboard: [
        [
          { text: "🔎 Определение", callback_data: "def" },
          { text: "🧾 Краткий алгоритм", callback_data: "algo" }
        ],
        [
          { text: "📋 Таблица (вики)", callback_data: "table" },
          { text: "📘 Скачать главу", callback_data: "pdf" }
        ],
        [{ text: "↩️ Главное меню", callback_data: "main" }]
      ]
    },
    parse_mode: "Markdown"
  };
}

// --- Таблица анафилаксии (вытащена и сжата из пособия)
const anaphylaxisTableMarkdown = `
*Алгоритм действий при анафилактическом шоке — кратко*

| Шаг | Действие | Дозировка / Примечание |
|-----|----------|------------------------|
| 1 | Положение пациента: лёжа с приподнятым ножным концом (Тренделенбург) | — |
| 2 | Венозный доступ затруднён? | Если ДА → дать *эпинефрин в/м*: <6 лет 0.15 мг; 6–12 лет 0.3 мг; >12 лет 0.5 мг |
| 3 | Обеспечить эффективный венозный/внутрикостный доступ | — |
| 4 | Эпинефрин iv (при доступе): 0.01 мг/кг (макс разовая 1 мг) | Повторять через 10–15 мин при необходимости |
| 5 | Глюкокортикоиды | Преднизолон 5 мг/кг |
| 6 | Струйная инфузия (кристаллоиды/коллоиды) | ~20 мл/кг; со скоростью ≥1 мл/кг/мин |
| 7 | Респираторная поддержка | Ингаляция 100% O₂; готовность к ИВЛ |
| 8 | При известном аллергене: | Зондовое промывание, жгут выше места инъекции, удалить жало, холод к месту |
| 9 | При гипотонии: | Дофамин 100 мг в 200 мл кристаллоидного раствора, 5–10 мкг/кг/мин |
| 10 | При бронхоспазме: | Сальбутамол (2 дозы); Аминофиллин 6 мг/кг в/в |
| Финал | Транспортировка в стационар, готовность к ИВЛ и реанимации | — |
`;

// --- Старт
bot.onText(/\/start/, (msg) => {
  bot.sendMessage(msg.chat.id,
    "🚨 *speedhelper_bot* — экстренные алгоритмы рядом с тобой.\nВыбери раздел 👇",
    mainMenuOptions()
  );
});

// --- Обработка reply клавиатуры
bot.on('message', (msg) => {
  const chatId = msg.chat.id;
  const text = (msg.text || '').trim();

  if (text === "🧠 Анафилактический шок") {
    return bot.sendMessage(chatId, anaphylaxisTableMarkdown, { parse_mode: "Markdown", ...shockInline() });
  }

  if (text === "📘 Скачать алгоритмы") {
    const pdf = "Algoritms_2018.pdf";
    if (fs.existsSync(pdf)) {
      return bot.sendDocument(chatId, fs.createReadStream(pdf));
    } else {
      return bot.sendMessage(chatId, "PDF не найден рядом с index.js. Положи Algoritms_2018.pdf в папку проекта.");
    }
  }

  if (text === "📞 Контакты") {
    return bot.sendMessage(chatId,
      "👩‍⚕️ Контакты проекта:\nTelegram: @MSL72Rph\nРазработка: TARS Systems\n",
      mainMenuOptions()
    );
  }

  // другие разделы — заглушки (можно заполнить по пособию)
  const quickMap = {
    "⚡ Травматический шок": "*Травматический шок — кратко*: остановка кровотечения, иммобилизация, O₂, инфузии, транспорт.",
    "🩸 Геморрагический шок": "*Геморрагический шок — кратко*: контроль кровотечения, O₂, инфузионная терапия, TXA при показаниях.",
    "🔥 Ожоговый шок": "*Ожоговый шок — кратко*: охлаждение, доступ, инфузия, анальгезия, перевязки.",
    "🧫 Инф.-токсич. шок": "*Инф.-токсич. шок — кратко*: O₂, инфузии, глюкокортикоиды, срочный транспорт.",
    "♥️ Острая СЛН / ОДН": "*Острая сердечная/дыхательная недостаточность*: O₂, позиционирование, подготовка к ИВЛ/ЭКГ."
  };

  if (quickMap[text]) {
    return bot.sendMessage(chatId, quickMap[text], { parse_mode: "Markdown", ...mainMenuOptions() });
  }

  // fallback — показываем главное меню
  bot.sendMessage(chatId, "Выбери раздел из меню 👇", mainMenuOptions());
});

// --- Обработка inline callback
bot.on('callback_query', (callbackQuery) => {
  const data = callbackQuery.data;
  const chatId = callbackQuery.message.chat.id;
  bot.answerCallbackQuery(callbackQuery.id).catch(()=>{});

  if (data === "def") {
    return bot.sendMessage(chatId, "*Анафилактический шок*: тяжёлая немедленная аллергическая реакция с нарушением гемодинамики и дыхания.", { parse_mode: "Markdown" });
  }
  if (data === "algo") {
    return bot.sendMessage(chatId,
      "*Краткий алгоритм:*\n1) Позиция и безопасность\n2) Эпинефрин (IM/IV по доступу)\n3) O₂, доступ, инфузии\n4) Глюкокортикоиды, антигистаминные при показаниях\n5) Транспорт в стационар",
      { parse_mode: "Markdown" }
    );
  }
  if (data === "table") {
    return bot.sendMessage(chatId, anaphylaxisTableMarkdown, { parse_mode: "Markdown" });
  }
  if (data === "pdf") {
    const pdf = "Algoritms_2018.pdf";
    if (fs.existsSync(pdf)) {
      return bot.sendDocument(chatId, fs.createReadStream(pdf));
    } else {
      return bot.sendMessage(chatId, "PDF не найден рядом с index.js.");
    }
  }
  if (data === "main") {
    return bot.sendMessage(chatId, "Возвращаемся в главное меню.", mainMenuOptions());
  }
});

process.on('unhandledRejection', (err) => {
  console.error('Unhandled Rejection:', err);
});
