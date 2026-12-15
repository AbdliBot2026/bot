const { default: makeWASocket, useMultiFileAuthState, DisconnectReason } = require('@whiskeysockets/baileys')
const pino = require('pino')
const readline = require('readline')
const ask = (q) => { const rl = readline.createInterface({ input: process.stdin, output: process.stdout }); return new Promise((res) => rl.question(q, (ans) => { rl.close(); res(ans) })) }
async function start() {
  const { state, saveCreds } = await useMultiFileAuthState('auth')
  const sock = makeWASocket({ auth: state, logger: pino({ level: 'silent' }), printQRInTerminal: false, browser: ['Bot', 'Chrome', '1.0'] })
  sock.ev.on('creds.update', saveCreds)
  if (!state.creds.registered) {
    await new Promise(r => setTimeout(r, 5000))
    const num = await ask('اكتب رقم الواتساب: ')
    try {
      const code = await sock.requestPairingCode(num.trim())
      console.log('الكود بتاعك هو: ' + code)
    } catch(e) { console.log('حصل خطأ'); }
  }
  sock.ev.on('connection.update', (update) => {
    const { connection, lastDisconnect } = update
    if (connection === 'close') {
      const shouldReconnect = lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut
      if (shouldReconnect) start()
    } else if (connection === 'open') { console.log('البوت اتوصل!') }
  })
  sock.ev.on('messages.upsert', async ({ messages }) => {
    const msg = messages[0]
    if (!msg.message || msg.key.fromMe) return
    const from = msg.key.remoteJid
    const text = msg.message.conversation || msg.message.extendedTextMessage?.text || ''
    if (text.toLowerCase() === 'hi' || text === 'هاي') { await sock.sendMessage(from, { text: 'هلا بيك! البوت شغال' }) }
  })
}
start()
