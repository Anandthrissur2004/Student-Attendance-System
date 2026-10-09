const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');

console.log('Initializing WhatsApp client...');

// LocalAuth saves the session details to a local folder (.wwebjs_auth)
// so you only need to scan the QR code once.
const client = new Client({
    authStrategy: new LocalAuth({
        dataPath: './.wwebjs_auth'
    }),
    puppeteer: {
        args: ['--no-sandbox', '--disable-setuid-sandbox']
    }
});

// Display the QR code in the terminal
client.on('qr', (qr) => {
    console.log('\n--- SCAN THIS QR CODE WITH WHATSAPP ---');
    qrcode.generate(qr, { small: true });
    console.log('----------------------------------------\n');
});

client.on('ready', () => {
    console.log('WhatsApp Client is ready!');

    const targetNumber = '+916238160732';
    const message = 'Hello from Node.js (whatsapp-web.js)!';

    // Format phone number to WhatsApp format: countrycode + number + @c.us
    const chatId = targetNumber.replace(/\D/g, '') + '@c.us';

    console.log(`Sending message to ${chatId}...`);
    client.sendMessage(chatId, message)
        .then(response => {
            console.log('Success! Message sent successfully.');
            console.log('Message ID:', response.id._serialized);
            // Close the client after sending
            client.destroy();
        })
        .catch(err => {
            console.error('Failed to send message:', err);
            client.destroy();
        });
});

client.on('auth_failure', (msg) => {
    console.error('Authentication failure:', msg);
});

client.initialize();