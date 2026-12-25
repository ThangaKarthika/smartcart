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

async function promptCredentials() {
  const rl = readline.createInterface({ input, output });
  try {
    const name = (await rl.question("Admin name: ")).trim();
    const email = (await rl.question("Admin email: ")).trim().toLowerCase();
    rl.close();

    const password = await readHiddenLine(
      "Admin password (min 10 chars, input hidden): "
    );
    return { name, email, password };
  } catch (err) {
    rl.close();
    throw err;
  }
}

async function main() {
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "Refusing to run createAdmin.js in production mode (NODE_ENV=production)."
    );
  }

  let name =
    typeof process.env.ADMIN_NAME === "string"
      ? process.env.ADMIN_NAME.trim()
      : "";
  let email =
    typeof process.env.ADMIN_EMAIL === "string"
      ? process.env.ADMIN_EMAIL.trim().toLowerCase()
      : "";
  let password =
    typeof process.env.ADMIN_PASSWORD === "string"
      ? process.env.ADMIN_PASSWORD
      : "";

  if (!name || !email || !password) {
    if (!input.isTTY) {
      throw new Error(
        "Missing ADMIN_NAME, ADMIN_EMAIL, or ADMIN_PASSWORD environment variables (and no interactive TTY available)."
      );
    }
    const prompted = await promptCredentials();
    name = name || prompted.name;
    email = email || prompted.email;
    password = password || prompted.password;
  }

  if (name.length < 2) {
    throw new Error("Admin name must be at least 2 characters.");
  }

  if (!EMAIL_REGEX.test(email)) {
    throw new Error("Please provide a valid admin email address.");
  }

  if (password.length < 10) {
    throw new Error(
      "Admin password must be at least 10 characters long for security."
    );
  }

  const db = await getDb();

  const existingUser = await db.orm.public.User.where((u) =>
    u.email.eq(email)
  ).first();

  if (existingUser) {
    if (existingUser.role === "ADMIN") {
      console.log(
        `An ADMIN account already exists for ${email}. No changes were made.`
      );
      return;
    }

    throw new Error(
      `An existing ${existingUser.role} account already uses ${email}. Refusing to modify customer accounts — use a different email address for your dev ADMIN.`
    );
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS);

  const created = await db.orm.public.User.create({
    name,
    email,
    passwordHash,
    role: "ADMIN",
  });

  console.log("Development ADMIN account created successfully:");
  console.log(`  ID:    ${created.id}`);
  console.log(`  Name:  ${created.name}`);
  console.log(`  Email: ${created.email}`);
  console.log(`  Role:  ${created.role}`);
}

main()
  .catch((err) => {
    console.error("Error:", err.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closeDb();
  });
