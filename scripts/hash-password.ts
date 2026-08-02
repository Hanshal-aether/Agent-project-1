import bcrypt from 'bcryptjs';

const password = process.argv[2];
if (!password) {
  console.error('Usage: npx tsx scripts/hash-password.ts "your-chosen-password"');
  process.exit(1);
}

const hash = bcrypt.hashSync(password, 10);
console.log('\nAdd this as your ADMIN_PASSWORD_HASH environment variable:\n');
console.log(hash);
console.log('\n(Keep the password itself somewhere safe — this hash cannot be reversed back to it.)\n');
