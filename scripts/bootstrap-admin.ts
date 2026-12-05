/**
 * Green City admin bootstrap — Phase 2.
 * Creates (or updates) the first admin account from env vars.
 * Usage:  ADMIN_EMAIL="admin@example.com" ADMIN_PASSWORD="..." MONGODB_URI="mongodb+srv://..." npm run bootstrap-admin
 * The password is never hardcoded — it comes only from ADMIN_PASSWORD
 * and is stored as a bcrypt hash (10 rounds).
 */
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { connectDB } from "../src/lib/db";
import { User } from "../src/lib/models";

async function main() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    console.error("MONGODB_URI is required to bootstrap an admin.");
    process.exit(1);
  }
  if (!email) {
    console.error("ADMIN_EMAIL is required to bootstrap an admin.");
    process.exit(1);
  }
  if (!password || password.length < 8) {
    console.error("ADMIN_PASSWORD is required and must be at least 8 characters.");
    process.exit(1);
  }

  await connectDB();
  const passwordHash = await bcrypt.hash(password, 10);
  const admin = await User.findOneAndUpdate(
    { email },
    {
      $set: { name: "Green City Admin", passwordHash, role: "admin" },
      $setOnInsert: { xp: 0, streak: 0 },
    },
    { upsert: true, new: true },
  );
  console.log(`Admin account ready: ${admin.email} (role: ${admin.role})`);
  await mongoose.disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
