const dotenv = require("dotenv");
const readline = require("node:readline/promises");
const { stdin: input, stdout: output } = require("node:process");
const bcrypt = require("bcrypt");

// Load environment variables without printing them
dotenv.config();

const { getDb, closeDb } = require("../lib/prisma");

const BCRYPT_SALT_ROUNDS = 10;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function readHiddenLine(promptText) {
  return new Promise((resolve, reject) => {
    if (!input.isTTY) {
      reject(
        new Error(
          "An interactive terminal is required to enter the new password securely."
        )
      );
      return;
    }

    const rl = readline.createInterface({ input, output, terminal: true });

    const onData = (char) => {
      const str = String(char);
      if (str === "\n" || str === "\r" || str === "\u0004") {
        output.write("\n");
        input.removeListener("data", onData);
      } else if (str === "\u0003") {
        output.write("\n");
        input.removeListener("data", onData);
        rl.close();
        reject(new Error("Cancelled by user."));
      } else {
        output.write("*");
      }
    };

    output.write(promptText);
    const originalWrite = rl._writeToOutput;
    rl._writeToOutput = () => {};
    input.on("data", onData);

    rl.question("")
      .then((answer) => {
        input.removeListener("data", onData);
        rl._writeToOutput = originalWrite;
        rl.close();
        resolve(answer);
      })
      .catch((err) => {
        input.removeListener("data", onData);
        rl._writeToOutput = originalWrite;
        rl.close();
        reject(err);
      });
  });
}

async function promptEmail() {
  const rl = readline.createInterface({ input, output });
  try {
    return (await rl.question("Existing ADMIN email: ")).trim().toLowerCase();
  } finally {
    rl.close();
  }
}

async function main() {
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "Refusing to run resetAdminPassword.js in production mode (NODE_ENV=production)."
    );
  }

  let email =
    typeof process.env.ADMIN_EMAIL === "string"
      ? process.env.ADMIN_EMAIL.trim().toLowerCase()
      : "";

  if (!email) {
    if (!input.isTTY) {
      throw new Error(
        "Missing ADMIN_EMAIL environment variable (and no interactive TTY available)."
      );
    }
    email = await promptEmail();
  }

  if (!EMAIL_REGEX.test(email)) {
    throw new Error("Please provide a valid email address.");
  }

  const db = await getDb();

  const existingUser = await db.orm.public.User.where((u) =>
    u.email.eq(email)
  ).first();

  if (!existingUser) {
    throw new Error(`No account found with email ${email}. No changes made.`);
  }

  if (existingUser.role !== "ADMIN") {
    throw new Error(
      `Account ${email} has role ${existingUser.role}. Refusing to modify non-ADMIN accounts.`
    );
  }

  const newPassword = await readHiddenLine(
    "New ADMIN password (min 10 chars, input hidden): "
  );

  if (newPassword.length < 10) {
    throw new Error("New password must be at least 10 characters long.");
  }

  const confirmPassword = await readHiddenLine(
    "Confirm new ADMIN password (input hidden): "
  );

  if (newPassword !== confirmPassword) {
    throw new Error("Passwords do not match. No changes made.");
  }

  const passwordHash = await bcrypt.hash(newPassword, BCRYPT_SALT_ROUNDS);

  await db.orm.public.User.where((u) => u.id.eq(existingUser.id)).updateFirst({
    passwordHash,
    updatedAt: new Date(),
  });

  console.log(`Password updated successfully for ADMIN account: ${email}`);
}

main()
  .catch((err) => {
    console.error("Error:", err.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closeDb();
  });
