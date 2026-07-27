const nodemailer = require("nodemailer");

let transporter;
let fromAddress;
let fromName;

/**
 * Configure the mail transporter.
 * @param {object} config
 * @param {string} config.user - SMTP/email username (required)
 * @param {string} config.pass - SMTP/email password or app-password (required)
 * @param {string} [config.service="gmail"] - nodemailer well-known service name
 * @param {string} [config.host] - custom SMTP host (overrides `service` if provided)
 * @param {number} [config.port] - custom SMTP port
 * @param {boolean} [config.secure] - use TLS (defaults to true when port is 465)
 * @param {string} [config.from] - "From" email address (defaults to `user`)
 * @param {string} [config.fromName="OTP Service"] - "From" display name
 */
function configure(config = {}) {
  const {
    user,
    pass,
    service = "gmail",
    host,
    port,
    secure,
    from,
    fromName: configuredFromName,
  } = config;

  if (!user || !pass) {
    throw new Error("otp-mailer: 'user' and 'pass' are required in configure()");
  }

  fromAddress = from || user;
  fromName = configuredFromName || "OTP Service";

  // const transportOptions = host
  //   ? {
  //       host,
  //       port: port || 587,
  //       secure: secure !== undefined ? secure : port === 465,
  //       auth: { user, pass },
  //     }
  //   : { service, auth: { user, pass } };

  const transportOptions = host
  ? {
      host,
      port: port || 587,
      secure: secure !== undefined ? secure : port === 465,
      auth: { user, pass },
      family: 4,   // force IPv4, IPv6 connectivity issues avoid karne ke liye
    }
  : { service, auth: { user, pass }, family: 4 };

  transporter = nodemailer.createTransport(transportOptions);
}

/**
 * Optional: verify SMTP credentials once (e.g. at app startup).
 * Not called automatically on every send to avoid extra latency.
 */
async function verifyConnection() {
  if (!transporter) {
    throw new Error("otp-mailer: call configure() before verifyConnection()");
  }
  return transporter.verify();
}

function buildEmailHtml({ otp, expiryMinutes, appName, subject }) {
  return `<!doctype html>
<html>
  <body style="margin:0;padding:0;background-color:#f4f5f7;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f5f7;padding:32px 0;">
      <tr>
        <td align="center">
          <table role="presentation" width="480" cellpadding="0" cellspacing="0" style="background-color:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,0.06);">
            <tr>
              <td style="background-color:#4f46e5;padding:24px 32px;">
                <span style="color:#ffffff;font-size:18px;font-weight:600;">${appName}</span>
              </td>
            </tr>
            <tr>
              <td style="padding:32px;">
                <h2 style="margin:0 0 8px;color:#111827;font-size:20px;">${subject}</h2>
                <p style="margin:0 0 24px;color:#6b7280;font-size:14px;line-height:1.5;">
                  Use the code below to complete your verification. This code will expire in
                  <strong>${expiryMinutes} minute${expiryMinutes === 1 ? "" : "s"}</strong>.
                </p>
                <div style="background-color:#f3f4f6;border-radius:8px;padding:20px;text-align:center;margin-bottom:24px;">
                  <span style="font-size:32px;font-weight:700;letter-spacing:8px;color:#111827;">${otp}</span>
                </div>
                <p style="margin:0;color:#9ca3af;font-size:12px;line-height:1.5;">
                  If you didn't request this code, you can safely ignore this email.
                  Never share this code with anyone.
                </p>
              </td>
            </tr>
            <tr>
              <td style="padding:16px 32px;background-color:#fafafa;border-top:1px solid #eee;">
                <span style="color:#9ca3af;font-size:11px;">This is an automated message from ${appName}.</span>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

function buildEmailText({ otp, expiryMinutes, appName }) {
  return `${appName}\n\nYour verification code is: ${otp}\nThis code expires in ${expiryMinutes} minute(s).\n\nIf you didn't request this, please ignore this email.`;
}

/**
 * Send an OTP email.
 * @param {string} email - recipient
 * @param {string} otp
 * @param {object} [options]
 * @param {string} [options.subject="Your verification code"]
 * @param {number} [options.expiryMinutes=5]
 * @param {string} [options.appName="Your App"]
 */
async function sendMail(email, otp, options = {}) {
  if (!transporter) {
    throw new Error("otp-mailer: call configure() before sending mail");
  }

  const {
    subject = "Your verification code",
    expiryMinutes = 5,
    appName = "Your App",
  } = options;

  const templateData = { otp, expiryMinutes, appName, subject };

  await transporter.sendMail({
    from: `"${fromName}" <${fromAddress}>`,
    to: email,
    subject,
    text: buildEmailText(templateData),
    html: buildEmailHtml(templateData),
  });
}

module.exports = {
  configure,
  verifyConnection,
  sendMail,
};
