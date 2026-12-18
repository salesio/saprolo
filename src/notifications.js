const { db, getSetting } = require("./db");
const { sendMail } = require("./mailer");

const money = n => "R " + Number(n || 0).toLocaleString("en-ZA", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function buildMessage(template, context) {
  const company = getSetting("company");
  const { quote, status, note, extra = {} } = context;
  const statusEntry = status ? getSetting("statuses").find(s => s.key === status) : null;
  const label = statusEntry?.label || status || "";
  const customerMessage = statusEntry?.customer || "";
  const greeting = `Hi ${quote.contact_name || "there"},`;
  const signature = `\n\nSAPROLO Procurement & Logistics\n${company.phone} · ${company.email}`;

  switch (template) {
    case "request_received":
      return {
        subject: `SAPROLO request received: ${quote.reference}`,
        text: `${greeting}\n\nThank you for your request. We received it and will review it shortly.\n\nService: ${quote.service_option === "collect" ? "Collection from your address" : "Delivery to the SAPROLO warehouse"}\nRoute: ${quote.destination}\n${extra.estimate ? `Indicative estimate: ${money(extra.estimate)} (subject to confirmation)\n` : ""}\nReference: ${quote.reference}${signature}`
      };
    case "quote_sent":
      return {
        subject: `SAPROLO quotation ${quote.reference}`,
        text: `${greeting}\n\nPlease find your SAPROLO quotation attached.\n\nTotal: ${money(extra.total)} (excl. VAT and duties)\nValid until: ${extra.validUntil || "to be confirmed"}\n\nAccept or decline online:\n${extra.acceptUrl || ""}${signature}`
      };
    case "milestone":
      return {
        subject: `SAPROLO update for ${quote.reference}: ${label}`,
        text: `${greeting}\n\n${customerMessage || label}\n${note ? `\n${note}\n` : ""}\nReference: ${quote.reference}${signature}`
      };
    case "customer_accepted":
      return {
        subject: `SAPROLO quotation accepted: ${quote.reference}`,
        text: `${greeting}\n\nThank you – we received your acceptance of quotation ${quote.reference}. Our team will contact you to confirm the next steps.${signature}`
      };
    case "customer_declined":
      return {
        subject: `SAPROLO quotation response: ${quote.reference}`,
        text: `${greeting}\n\nThank you for your response on quotation ${quote.reference}. Our team will contact you if anything can be adjusted.${signature}`
      };
    case "admin_message":
    default:
      return {
        subject: `SAPROLO update for ${quote.reference}${label ? `: ${label}` : ""}`,
        text: `${greeting}\n\n${customerMessage || note || "There is an update on your request."}\n${extra.quotedAmount ? `Quoted amount: ${money(extra.quotedAmount)}\n` : ""}${note ? `\n${note}\n` : ""}\nReference: ${quote.reference}${signature}`
      };
  }
}

// Builds, sends and records a customer notification. Never throws: a failed
// email should not roll back the operational action that triggered it.
async function notifyCustomer({ quote, template, status, note, extra = {}, subject, text, attachments }) {
  if (!quote?.contact_email) return null;
  const built = subject && text ? { subject, text } : buildMessage(template, { quote, status, note, extra });
  const info = db.run(
    `INSERT INTO notifications (quote_id, channel, template, recipient, subject, body, status)
     VALUES (?, 'email', ?, ?, ?, ?, 'queued')`,
    [quote.id || null, template, quote.contact_email, built.subject, built.text]
  );
  const id = Number(info.lastInsertRowid);
  try {
    const result = await sendMail({ to: quote.contact_email, subject: built.subject, text: built.text, attachments });
    const statusValue = result.queued ? "sent" : "logged";
    db.run("UPDATE notifications SET status = ?, error = ?, sent_at = CASE WHEN ? = 'sent' THEN CURRENT_TIMESTAMP ELSE sent_at END WHERE id = ?", [
      statusValue, result.reason || null, statusValue, id
    ]);
    return { id, queued: result.queued, reason: result.reason || null };
  } catch (err) {
    db.run("UPDATE notifications SET status = 'failed', error = ? WHERE id = ?", [String(err.message).slice(0, 500), id]);
    return { id, queued: false, error: err.message };
  }
}

async function resendNotification(id) {
  const row = db.get("SELECT * FROM notifications WHERE id = ?", [Number(id)]);
  if (!row) throw new Error("Notification not found.");
  const result = await sendMail({ to: row.recipient, subject: row.subject, text: row.body });
  const status = result.queued ? "sent" : "logged";
  db.run("UPDATE notifications SET status = ?, error = ?, sent_at = CASE WHEN ? = 'sent' THEN CURRENT_TIMESTAMP ELSE sent_at END WHERE id = ?", [
    status, result.reason || null, status, row.id
  ]);
  return { status, reason: result.reason || null };
}

module.exports = { notifyCustomer, resendNotification, buildMessage };
