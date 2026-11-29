const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');

const STORE_FILE = path.join(__dirname, 'data', 'store.json');
const PHONE_TO_RESET = '254703662179';
const NEW_PASSWORD = 'Admin@123';

async function resetPassword() {
  const raw = fs.readFileSync(STORE_FILE, 'utf8');
  const data = JSON.parse(raw);
  
  const user = data.users.find(u => u.phone === PHONE_TO_RESET);
  if (!user) {
    console.log(`User with phone ${PHONE_TO_RESET} not found`);
    return;
  }
  
  console.log(`Found user: ${user.username} (${user.email})`);
  user.passwordHash = await bcrypt.hash(NEW_PASSWORD, 10);
  
  fs.writeFileSync(STORE_FILE, JSON.stringify(data, null, 2), 'utf8');
  console.log(`Password reset to: ${NEW_PASSWORD}`);
  console.log('Done!');
}

resetPassword().catch(console.error);
