require("dotenv").config();
const readline = require("readline");
const otpMailer = require("../index");

otpMailer.configure({
  user: process.env.EMAIL_USER,
  pass: process.env.EMAIL_PASS,
});

const testEmail = process.env.TEST_EMAIL || "skumarmishra510@gmail.com";

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const ask = (q) => new Promise((resolve) => rl.question(q, resolve));

(async () => {
  try {
    console.log(`Sending OTP to ${testEmail} ...`);
    await otpMailer.send({ email: testEmail, appName: "My App" });
    console.log("OTP sent! Check your inbox.");

    const enteredOtp = await ask("Enter the OTP you received: ");

    const result = otpMailer.verify({ email: testEmail, otp: enteredOtp.trim() });
    console.log("Verification result:", result);
  } catch (err) {
    console.error("Error:", err.message);
  } finally {
    rl.close();
  }
})();