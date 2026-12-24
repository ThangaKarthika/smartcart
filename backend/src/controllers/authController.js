const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { getDb } = require("../lib/prisma");
const {
  AUTH_COOKIE_NAME,
  getJwtSecret,
} = require("../middleware/authMiddleware");

const BCRYPT_SALT_ROUNDS = 10;
const TOKEN_EXPIRES_IN = "7d";
const COOKIE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function sanitizeUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
  };
}

function setAuthCookie(res, token) {
  res.cookie(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: COOKIE_MAX_AGE_MS,
    path: "/",
  });
}

function clearAuthCookie(res) {
  res.clearCookie(AUTH_COOKIE_NAME, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
  });
}

function signAuthToken(user) {
  return jwt.sign({ userId: user.id, role: user.role }, getJwtSecret(), {
    expiresIn: TOKEN_EXPIRES_IN,
  });
}

async function register(req, res, next) {
  try {
    const rawName = typeof req.body?.name === "string" ? req.body.name.trim() : "";
    const rawEmail =
      typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
    const password =
      typeof req.body?.password === "string" ? req.body.password : "";

    if (!rawName || rawName.length < 2) {
      return res.status(400).json({
        success: false,
        message: "Please enter your full name (at least 2 characters).",
      });
    }

    if (!EMAIL_REGEX.test(rawEmail)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email address.",
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 8 characters long.",
      });
    }

    const db = await getDb();

    const existingUser = await db.orm.public.User.where((u) =>
      u.email.eq(rawEmail)
    ).first();

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists.",
      });
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS);

    // Public registration ALWAYS assigns CUSTOMER role (never trusts req.body.role)
    const createdUser = await db.orm.public.User.create({
      name: rawName,
      email: rawEmail,
      passwordHash,
      role: "CUSTOMER",
    });

    const token = signAuthToken(createdUser);
    setAuthCookie(res, token);

    return res.status(201).json({
      success: true,
      message: "Account created successfully.",
      data: {
        user: sanitizeUser(createdUser),
      },
    });
  } catch (err) {
    return next(err);
  }
}

async function login(req, res, next) {
  try {
    const rawEmail =
      typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
    const password =
      typeof req.body?.password === "string" ? req.body.password : "";

    if (!EMAIL_REGEX.test(rawEmail) || !password) {
      return res.status(400).json({
        success: false,
        message: "Please enter both a valid email and your password.",
      });
    }

    const db = await getDb();

    const user = await db.orm.public.User.where((u) =>
      u.email.eq(rawEmail)
    ).first();

    // Always use the same generic message to prevent email enumeration
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    const token = signAuthToken(user);
    setAuthCookie(res, token);

    return res.status(200).json({
      success: true,
      message: "Logged in successfully.",
      data: {
        user: sanitizeUser(user),
      },
    });
  } catch (err) {
    return next(err);
  }
}

function logout(req, res) {
  clearAuthCookie(res);
  return res.status(200).json({
    success: true,
    message: "Logged out successfully.",
  });
}

async function getCurrentUser(req, res, next) {
  try {
    const db = await getDb();
    const user = await db.orm.public.User.where((u) =>
      u.id.eq(req.user.id)
    ).first();

    if (!user) {
      clearAuthCookie(res);
      return res.status(401).json({
        success: false,
        message: "Account not found. Please log in again.",
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        user: sanitizeUser(user),
      },
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = { register, login, logout, getCurrentUser };
