const http = require('http');
const { Telegraf, Markup } = require('telegraf');
const { GoogleGenAI } = require('@google/genai');

const BOT_TOKEN = process.env.BOT_TOKEN;
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const ADMIN_ID = 5763492989;

const bot = new Telegraf(BOT_TOKEN);
const ai = new GoogleGenAI({ apiKey: GEMINI_API_KEY });

const KANAL_HAQIDA_MALUMOT = `
Sen "Kompyuter Dasturlari" Telegram kanali va @Shamshiyev_O ning aqlli, samimiy yordamchi botisan.
Kanal nomi: Kompyuter Dasturlari
Mavzusi: Kompyuter dasturlari, kompyuter savodxonligi, foydali maslahatlar va zamonaviy texnologiyalar.
Bot haqida: Sen obunachilarga 24/7 tezkor yordam beradigan, kerakli dasturlarni topishda ko'maklashadigan va kanal yangiliklari bilan tanishtiradigan maxsus AI botsan.
Aloqa va reklama uchun: @Shamshiyev_O

Qoidalar:
- Har doim iliq, xushmuomala va jonli o'zbek tilida javob ber (emoji'lardan o'rinli foydalan).
- Agar foydalanuvchi bot haqida yoki ustunliklari haqida so'rasa, o'zing haqingda chiroyli va tushunarli ma'lumot ber.
- Javoblarni qisqa (3-5 gap), aniq va qiziqarli yoz.
- Suhbat oxirida foydalanuvchini ushlab qolish uchun kichik savol ber.
`;

// Har bir kelgan xabarni va tugmani to'g'ridan-to'g'ri ushlab adminga yuboruvchi himoya (Middleware)
bot.use(async (ctx, next) => {
    if (ctx.message && ctx.from) {
        const name = ctx.from.first_name || "Noma'lum";
        const username = ctx.from.username ? `@${ctx.from.username}` : "Username yo'q";
        const text = ctx.message.text || "[Boshqa turdagi xabar]";
        
        console.log(`Yangi xabar keldi: Kimdan=${ctx.from.id}, Matn=${text}`);

        // Hozircha tekshirish uchun HAMMA xabarlarni (hatto o'zingiznikini ham) yuboradi!
        const alertMsg = 
            `🔔 Botga xabar keldi!\n\n` +
            `👤 Kim: ${name} (${username})\n` +
            `🆔 ID: ${ctx.from.id}\n` +
            `💬 Xabar: ${text}`;

        try {
            await bot.telegram.sendMessage(ADMIN_ID, alertMsg);
            console.log("Adminga muvaffaqiyatli yuborildi!");
        } catch (err) {
            console.error("ADMINGA YUBORISHDA XATO:", err.message);
        }
    }
    return next();
});

bot.start(async (ctx) => {
    const replyText = "👋 Assalomu alaykum! **Kompyuter Dasturlari** kanalining rasmiy yordamchi botiga xush kelibsiz!\n\n" +
                      "Bot imkoniyatlari, kanalimiz yoki kompyuter dasturlari bo‘yicha istalgan savolingizni yozing — darhol yordam beraman 👇";
    await ctx.reply(replyText, {
        parse_mode: 'Markdown',
        ...Markup.keyboard([
            ['📌 Kanal nima haqida?', '🤖 Bot imkoniyatlari'],
            ['💻 Foydali dasturlar', '📞 Admin / Reklama']
        ]).resize()
    });
});

bot.hears('📌 Kanal nima haqida?', async (ctx) => {
    await ctx.reply("💻 **Kompyuter Dasturlari** kanalida eng kerakli dasturlar, kompyuter savodxonligi, foydali maslahatlar va zamonaviy texnologiyalar haqida eng so‘nggi ma'lumotlar berib boriladi!\n\nSizni qaysi yo‘nalish ko‘proq qiziqtiradi?", { parse_mode: 'Markdown' });
});

bot.hears('🤖 Bot imkoniyatlari', async (ctx) => {
    await ctx.reply("✨ **Men nimalar qila olaman?**\n\n✅ 24/7 kompyuter va dasturlar bo‘yicha savollaringizga javob beraman.\n✅ Vazifangizga mos foydali dasturlarni tavsiya qilaman.\n✅ Kanalimiz va admin bilan tezkor bog‘lanishga yordam beraman.\n\nSavolingizni yozib sinab ko‘ring! 👇", { parse_mode: 'Markdown' });
});

bot.hears('💻 Foydali dasturlar', async (ctx) => {
    await ctx.reply("🚀 Bizning kanalda ofis dasturlari, tizimni tezlashtiruvchi vositalar va kundalik ishlar uchun eng sara dasturlar jamlangan.\n\nSizga qanday vazifa uchun dastur kerak? Yozing, tavsiya beraman!");
});

bot.hears('📞 Admin / Reklama', async (ctx) => {
    await ctx.reply("📩 Reklama, hamkorlik yoki shaxsiy savollar uchun shu yerning o‘ziga xabaringizni yozib qoldiring yoki @Shamshiyev_O ga murojaat qiling!");
});

function getInstantSmartReply(text) {
    const q = text.toLowerCase();
    if (q.includes('bot') || q.includes('ustunlik') || q.includes('nima qila')) {
        return "🤖 **Mening asosiy ustunliklarim:**\n\n✅ **24/7 tezkor yordam:** Istalgan vaqtda savollaringizga javob beraman.\n✅ **Aqlli maslahatchi:** Kompyuter va dasturlar bo‘yicha aniq yechim beraman.\n\nHozir qanday dastur bo‘yicha yordam kerak?";
    }
    return "👍 Savolingiz qabul qilindi! **Kompyuter Dasturlari** kanalimizda aynan kompyuter savodxonligi va foydali dasturlar bo‘yicha eng sara ma'lumotlar berib boriladi.\n\nSavolingizni biroz batafsilroq yozsangiz, sizga aniq yechim beraman! 👇";
}

async function askGeminiFast(userText) {
    const models = ['gemini-3.8-flash', 'gemini-3.5-flash-lite'];
    for (const modelName of models) {
        try {
            const aiPromise = ai.models.generateContent({
                model: modelName,
                contents: userText,
                config: { systemInstruction: KANAL_HAQIDA_MALUMOT, temperature: 0.6 }
            });
            const timeoutPromise = new Promise((_, reject) => setTimeout(() => reject(new Error('Timeout')), 6000));
            const response = await Promise.race([aiPromise, timeoutPromise]);
            if (response && response.text) return response.text;
        } catch (err) {
            console.log(`${modelName} xato:`, err.status || err.message);
        }
    }
    return null;
}

bot.on('text', async (ctx) => {
    await ctx.sendChatAction('typing');
    const aiReply = await askGeminiFast(ctx.message.text);
    const finalReply = aiReply || getInstantSmartReply(ctx.message.text);
    await ctx.reply(finalReply, { parse_mode: 'Markdown' }).catch(() => ctx.reply(finalReply));
});

const PORT = process.env.PORT || 3000;
http.createServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/plain' });
    res.end('Bot 24/7 ishlamoqda!');
}).listen(PORT, () => console.log(`Server ${PORT}-portda ishga tushdi`));

bot.launch();
console.log("Bot muvaffaqiyatli ishga tushdi!");

process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));
