require('dotenv').config();
const id = process.env.DISCORD_CLIENT_ID;
if (!id) { console.error('Set DISCORD_CLIENT_ID in .env first.'); process.exit(1); }
// View Channels + Send Messages + Embed Links
console.log(`\nInvite your bot:\nhttps://discord.com/oauth2/authorize?client_id=${id}&permissions=19456&scope=bot%20applications.commands\n`);
