const generateOTP = require("./lib/otp");
const store = require("./lib/store");
const mailer = require("./lib/mailer");

const DEFAULT_OTP_LENGTH = 6;
const DEFAULT_EXPIRY_MINUTES = 5;

let otpLength = DEFAULT_OTP_LENGTH;
let expiryMinutes = DEFAULT_EXPIRY_MINUTES;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isValidEmail(email) {
  return typeof email === "string" && EMAIL_RE.test(email);
}

/**
 * Configure the mailer + optional package-level settings.
 * @param {object} config - mailer config (user, pass, service/host, etc.)
 * @param {number} [config.otpLength=6]
 * @param {number} [config.expiryMinutes=5]
 */
function configure(config = {}) {
  const { otpLength: len, expiryMinutes: exp, ...mailerConfig } = config;

  if (len !== undefined) {
    if (!Number.isInteger(len) || len < 1) {
      throw new Error("otp-mailer: otpLength must be a positive integer");
    }
    otpLength = len;
  }

  if (exp !== undefined) {
    if (typeof exp !== "number" || exp <= 0) {
      throw new Error("otp-mailer: expiryMinutes must be a positive number");
    }
    expiryMinutes = exp;
  }

  mailer.configure(mailerConfig);
}

/**
 * Generate, email, and store an OTP for the given address.
 * @param {object} params
 * @param {string} params.email
 * @param {string} [params.subject]
 * @param {string} [params.appName]
 */
async function send({ email, subject, appName } = {}) {
  if (!isValidEmail(email)) {
    throw new Error("otp-mailer: a valid 'email' is required");
  }

  const otp = generateOTP(otpLength);
  const expiryMs = expiryMinutes * 60 * 1000;

  // Send the email FIRST. Only store the OTP once we know it actually
  // reached the provider — otherwise a failed send would leave behind
  // a "valid" OTP the user never received.
  await mailer.sendMail(email, otp, { subject, expiryMinutes, appName });

  store.set(email, { otp, expiry: Date.now() + expiryMs }, expiryMs);

  return { success: true };
}

/**
 * Verify an OTP for the given email. Single-use: succeeds at most once.
 * @param {object} params
 * @param {string} params.email
 * @param {string|number} params.otp
 * @returns {boolean}
 */
function verify({ email, otp } = {}) {
  if (!email || otp === undefined || otp === null || otp === "") {
    return false;
  }

  const data = store.get(email);

  if (!data) {
    return false;
  }

  if (Date.now() > data.expiry) {
    store.delete(email);
    return false;
  }

  // Compare as strings so "123456" and 123456 both work.
  if (String(data.otp) !== String(otp)) {
    return false;
  }

  store.delete(email);
  return true;
}

module.exports = {
  configure,
  send,
  verify,
};
