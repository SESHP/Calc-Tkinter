const { TelegramClient } = require("telegram");
const { StringSession } = require("telegram/sessions");

// Твои API credentials (получи на my.telegram.org)
const apiId = 25277265; // Замени на свой
const apiHash = "ee7c44da84aa89046092fb6acebc547e"; // Замени на свой

// Сессия (для первого логина используй пустую строку, потом вставь сохранённую)
const session = new StringSession("1AgAOMTQ5LjE1NC4xNjcuNDEBuy4DafG/ov/kSCwHx0jdNial/G7VPvAwb1l1PyOWH9rpielVpiidbCssxyxjXRV+9CJQVZNPWhM7GzO/VptubWFP6J7vYCrW1pg40pkhQhJ9LIUaJBTfEGA9T+OYp2Dmo+SaEhh3JRt7/WcTC8tuffQtVlkugDJ+4XH8pqk0hrTQUQg9INZ06cV6DurYEMmT9PXCsF7wx37AoKf+a3/pI9U0kjdtFJKPLvabTldDLkqTpJ6AtFL9OGKRsD1dENJgJ4P4IXMpcAkJbsE4TU49uoaHnabEY8cAns7yqgCvioolImYetmMq2cZqf6PxfSYjVpVHS2pZoKUbf91UvuTKQ/0=");

const client = new TelegramClient(session, apiId, apiHash, {
  connectionRetries: 5,
});

// Функция для извлечения информации о подарке
function extractGiftInfo(update) {
  try {
    // Ищем messageService с messageActionStarGiftUnique
    if (
      update.className === "UpdateNewMessage" ||
      update.className === "UpdateNewChannelMessage"
    ) {
      const message = update.message;

      if (
        message.action &&
        message.action.className === "MessageActionStarGiftUnique"
      ) {
        const action = message.action;
        const gift = action.gift;

        // Основные данные
        let giftTitle = "Подарок";
        let model = "Неизвестная модель";
        let background = "Неизвестный фон";
        let symbol = "Неизвестный символ";
        let giftId = "Неизвестный ID подарка";


        // Если это starGiftUnique, извлекаем атрибуты
        if (gift.className === "StarGiftUnique" && gift.attributes) {
          giftTitle = gift.title || "Подарок";
          // Извлекаем ID уникального подарка (обычно это поле num)
          giftId = gift.num ? gift.num.toString() : (gift.id ? gift.id.toString() : "Неизвестный ID подарка");

          for (const attr of gift.attributes) {
            if (attr.className === "StarGiftAttributeModel") {
              model = attr.name;
            } else if (attr.className === "StarGiftAttributeBackdrop") {
              background = attr.name;
            } else if (attr.className === "StarGiftAttributePattern") {
              symbol = attr.name;
            }
          }
        } else if (gift.className === "StarGift") {
          giftTitle = gift.title || "Подарок";
          // Извлекаем ID обычного подарка
          giftId = gift.id ? gift.id.toString() : "Неизвестный ID подарка";
        }

        let fromId = "Неизвестный ID";
        if (gift.released_by) {
          if (gift.released_by.className === "PeerUser") {
            fromId = gift.released_by.userId.toString();
          } else if (gift.released_by.className === "PeerChannel") {
            fromId = gift.released_by.channelId.toString();
          }
        }

        return {
          giftTitle,
          model,
          background,
          symbol,
          giftId,
          fromId,
          action,
        };
      }
    }

    return null;
  } catch (error) {
    console.error("Ошибка при обработке обновления:", error);
    return null;
  }
}

// Основная логика
(async () => {
  try {
    await client.connect();

    if (!client.session.authKey) {
      console.log("🔐 Требуется авторизация...");
      await client.start({
        phoneNumber: async () => {
          const phone = prompt("Введите номер телефона (с +): ");
          return phone;
        },
        password: async () => {
          const pwd = prompt("Введите пароль (если 2FA): ");
          return pwd;
        },
        phoneCode: async () => {
          const code = prompt("Введите код из SMS: ");
          return code;
        },
        onError: (err) => console.error("Ошибка авторизации:", err),
      });

      console.log("✅ Успешная авторизация!");
      console.log(
        "📌 Сохрани эту сессию для повторного использования (заменяй в StringSession):"
      );
      console.log(client.session.save());
    }

    console.log("👂 Слушаю обновления (подарки)...\n");

    // Слушаем обновления
    client.addEventHandler((update) => {
      const giftInfo = extractGiftInfo(update);

      if (giftInfo) {
        const {
          giftTitle,
          model,
          background,
          symbol,
          giftId,
          fromId,
        } = giftInfo;

        // Выводим в консоль в требуемом формате
        console.log(
          `🎁 Подарок ${giftTitle} ID: ${giftId} (${model} ${background} ${symbol}) от ${fromId}`
        );
        console.log("---");
      }
    });

    // Бесконечный цикл (слушаем в фоне)
    await new Promise(() => {});
  } catch (error) {
    console.error("❌ Критическая ошибка:", error);
  }
})();
