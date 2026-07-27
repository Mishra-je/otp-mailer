const crypto = require("crypto");

/**
 * Generates a cryptographically secure numeric OTP.
 * @param {number} length - Number of digits (default 6)
 * @returns {string} OTP as a zero-padded numeric string
 */
function generateOTP(length = 6) {
  if (!Number.isInteger(length) || length < 1) {
    throw new Error("otp-mailer: OTP length must be a positive integer");
  }

  let otp = "";
  for (let i = 0; i < length; i++) {
    otp += crypto.randomInt(0, 10).toString();
  }

  return otp;
}

module.exports = generateOTP;
