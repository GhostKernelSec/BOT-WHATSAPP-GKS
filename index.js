const {
  default: makeWASocket,
  useMultiFileAuthState
} = require("@whiskeysockets/baileys");

const P = require("pino");
const readline = require("readline");

async function startBot() {

  const { state, saveCreds } =
    await useMultiFileAuthState("./auth");

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });

  const sock = makeWASocket({
    auth: state,
    logger: P({ level: "silent" })
  });

  sock.ev.on("creds.update", saveCreds);

  // GERAR CÓDIGO DE PAREAMENTO
  if (!state.creds.registered) {

    rl.question("Digite seu número (ex: 5511999999999): ", async (num) => {

      try {
        const code = await sock.requestPairingCode(num.trim());

        console.log("\n📲 Código para conectar:");
        console.log("➡️", code, "\n");

        console.log("No WhatsApp:");
        console.log("Aparelhos conectados > Conectar com número");

      } catch (err) {

        console.log("❌ Erro ao gerar código:", err);

      } finally {
        rl.close();
      }

    });

  }

  // CONEXÃO
  sock.ev.on("connection.update", (update) => {

    if (update.connection === "open") {
      console.log("✅ Bot conectado com sucesso!");
    }

    if (update.connection === "close") {
      console.log("❌ Desconectado. Reiniciando...");
      startBot();
    }

  });

  // MENSAGENS
  sock.ev.on("messages.upsert", async (msg) => {

    const m = msg.messages[0];
    if (!m.message) return;

    const from = m.key.remoteJid;

    const text =
      m.message.conversation ||
      m.message.extendedTextMessage?.text;

    if (!text) return;

    console.log("📩 Mensagem:", text);

    if (text === "!oi") {

      await sock.sendMessage(from, {
        text: "Olá! Bot conectado 🤖"
      });

    }

  });

}

startBot();