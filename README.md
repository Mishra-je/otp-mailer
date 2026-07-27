# otp-mailer

Simple, dependency-light email OTP (One-Time Password) generator and verifier for Node.js — built on [Nodemailer](https://nodemailer.com/).

- 🔐 Cryptographically secure OTP generation
- 📧 Clean, ready-to-use HTML email template
- ⏱️ Automatic OTP expiry (in-memory, self-cleaning)
- ⚙️ Works with Gmail out of the box, or any custom SMTP server
- ✅ Single-use verification (OTP is invalidated after one successful check)

## Install

```bash
npm install otp-mailer
```

## Quick Start

```js
const otpMailer = require("otp-mailer");

otpMailer.configure({
  user: process.env.EMAIL_USER,   // your email address
  pass: process.env.EMAIL_PASS,   // app password / SMTP password
});

// Send an OTP
await otpMailer.send({ email: "user@example.com" });

// Verify it later
const isValid = otpMailer.verify({ email: "user@example.com", otp: "123456" });
```

> **Gmail users:** you need an [App Password](https://support.google.com/accounts/answer/185833), not your regular account password. Regular Gmail login/passwords will not work with SMTP.

## `configure(config)`

| Option          | Required | Default    | Description                                         |
|-----------------|----------|------------|------------------------------------------------------|
| `user`          | yes      | —          | Sender email / SMTP username                          |
| `pass`          | yes      | —          | Sender password / app password                        |
| `service`       | no       | `"gmail"`  | Any [Nodemailer well-known service](https://nodemailer.com/smtp/well-known/) |
| `host`          | no       | —          | Custom SMTP host (overrides `service` if set)          |
| `port`          | no       | `587`      | SMTP port (use `465` for implicit TLS)                 |
| `secure`        | no       | auto       | `true` for TLS; defaults to `true` when `port` is 465  |
| `from`          | no       | `user`     | "From" email address                                   |
| `fromName`      | no       | `"OTP Service"` | "From" display name                              |
| `otpLength`     | no       | `6`        | Number of digits in the generated OTP                  |
| `expiryMinutes` | no       | `5`        | How long the OTP stays valid                           |

### Custom SMTP example

```js
otpMailer.configure({
  user: "no-reply@yourdomain.com",
  pass: process.env.SMTP_PASS,
  host: "smtp.yourprovider.com",
  port: 587,
});
```

## `send({ email, subject, appName })`

Generates an OTP, emails it, and stores it (only after the email is confirmed sent).

```js
await otpMailer.send({
  email: "user@example.com",
  subject: "Your login code",   // optional
  appName: "My App",            // optional, shown in the email
});
```

Throws an error if the email is invalid or sending fails.

## `verify({ email, otp })`

Returns `true`/`false`. The OTP is deleted after the first check, whether it succeeds or fails due to expiry — so each OTP can only be used once.

```js
const ok = otpMailer.verify({ email: "user@example.com", otp: "123456" });
```

## Notes & Limitations

- OTPs are stored **in-memory** (per process). This is fine for a single-instance app or during development, but if you run multiple server instances/containers behind a load balancer, verification requests can land on a different instance than the one that sent the OTP. For production at scale, swap the in-memory store for Redis or your database.
- Never commit your `.env` file or real email credentials to source control or npm packages.
- OTPs are single-use and auto-expire; there's no built-in rate limiting on `send()` — add your own if you need to prevent OTP-spam abuse (e.g. a cooldown before allowing a resend to the same email).

## License

ISC
