const nodemailer = require("nodemailer");
const { getSetting } = require("./db");

let transporter = null;
if (process.env.SMTP_HOST) {
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: String(process.env.SMTP_SECURE) === "true",
    auth: process.env.SMTP_USER
      ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
      : undefined
  });
}

const from = process.env.MAIL_FROM || `SAPROLO <${getSetting("company").email}>`;

async function sendMail({ to, subject, text, replyTo, attachments }) {
  if (!transporter) {
    console.log(`\n[mail:dev] To: ${to}\nSubject: ${subject}\n${text}\n${attachments?.length ? `Attachments: ${attachments.map(a => a.filename).join(", ")}\n` : ""}`);
    return { queued: false, reason: "SMTP not configured; printed to server log." };
  }
  await transporter.sendMail({ from, to, subject, text, replyTo, attachments });
  return { queued: true };
}

module.exports = { sendMail };
