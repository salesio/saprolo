const PDFDocument = require("pdfkit");

const money = n => "R " + Number(n || 0).toLocaleString("en-ZA", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// Renders a branded A4 quotation and resolves with the PDF buffer.
function quotePdf({ quote, customer, company, lines, subtotal, acceptUrl }) {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ size: "A4", margin: 50 });
      const chunks = [];
      doc.on("data", chunk => chunks.push(chunk));
      doc.on("end", () => resolve(Buffer.concat(chunks)));
      doc.on("error", reject);

      const navy = "#0a2a66";
      const green = "#2fae3a";
      const muted = "#5b6b85";
      const width = doc.page.width - 100;

      // Header
      doc.rect(0, 0, doc.page.width, 110).fill(navy);
      doc.fillColor("#ffffff").font("Helvetica-Bold").fontSize(26).text("SAPROLO", 50, 32);
      doc.font("Helvetica").fontSize(9).fillColor("#cfe2ff")
        .text("PROCUREMENT & LOGISTICS · SOUTH AFRICA | MOZAMBIQUE", 50, 66);
      doc.font("Helvetica-Bold").fontSize(20).fillColor("#7ed321").text("QUOTATION", 50, 80);
      doc.font("Helvetica").fontSize(8).fillColor("#cfe2ff")
        .text(company.email, 400, 40, { width: 145, align: "right" })
        .text(company.phone, 400, 52, { width: 145, align: "right" })
        .text(company.warehouseCity, 400, 64, { width: 145, align: "right" });

      let y = 135;
      doc.fillColor(navy).font("Helvetica-Bold").fontSize(12).text(`Quote ${quote.reference}`, 50, y);
      doc.font("Helvetica").fontSize(9).fillColor(muted)
        .text(`Date: ${String(quote.created_at).slice(0, 10)}`, 350, y, { width: 195, align: "right" })
        .text(`Valid until: ${quote.valid_until || "To be confirmed"}`, 350, y + 12, { width: 195, align: "right" });

      y += 32;
      doc.fillColor(navy).font("Helvetica-Bold").fontSize(10).text("Prepared for", 50, y);
      doc.font("Helvetica").fontSize(9).fillColor("#0f1b33")
        .text(customer?.name || quote.contact_name, 50, y + 14)
        .text(customer?.company || quote.company || "", 50, y + 26)
        .text(customer?.email || quote.contact_email, 50, y + 38)
        .text(customer?.phone || quote.contact_phone, 50, y + 50);

      doc.font("Helvetica-Bold").fontSize(10).fillColor(navy).text("Shipment", 300, y);
      doc.font("Helvetica").fontSize(9).fillColor("#0f1b33")
        .text(`${quote.service_option === "collect" ? "Collection: " + (quote.collection_city || "customer address") : "Deliver to Johannesburg warehouse"}`, 300, y + 14, { width: 245 })
        .text(`Destination: ${quote.destination}`, 300, y + 26, { width: 245 })
        .text(`${quote.shipment_type === "bulk" ? `${quote.tons} t bulk` : `${quote.qty} pcs parcel`}`, 300, y + 38, { width: 245 });

      // Table
      y += 78;
      doc.rect(50, y, width, 22).fill("#eef4fb");
      doc.fillColor(navy).font("Helvetica-Bold").fontSize(8)
        .text("DESCRIPTION", 56, y + 7, { width: 260 })
        .text("QTY", 330, y + 7, { width: 40, align: "right" })
        .text("UNIT", 380, y + 7, { width: 70, align: "right" })
        .text("AMOUNT", 460, y + 7, { width: 85, align: "right" });
      y += 22;

      doc.font("Helvetica").fontSize(8.5).fillColor("#0f1b33");
      for (const line of lines) {
        const rowHeight = Math.max(20, doc.heightOfString(line.description, { width: 260 }) + 10);
        if (y + rowHeight > 700) { doc.addPage(); y = 50; }
        doc.text(line.description, 56, y + 5, { width: 260 })
          .text(String(line.qty), 330, y + 5, { width: 40, align: "right" })
          .text(money(line.unitPrice), 380, y + 5, { width: 70, align: "right" })
          .text(money(line.amount), 460, y + 5, { width: 85, align: "right" });
        doc.moveTo(50, y + rowHeight).lineTo(50 + width, y + rowHeight).strokeColor("#e3e9f2").lineWidth(0.5).stroke();
        y += rowHeight;
      }

      // Total
      y += 10;
      doc.rect(300, y, width - 250, 30).fill(navy);
      doc.fillColor("#ffffff").font("Helvetica-Bold").fontSize(11)
        .text("TOTAL (excl. VAT)", 310, y + 9)
        .text(money(subtotal), 410, y + 9, { width: 130, align: "right" });
      y += 48;

      doc.fillColor(muted).font("Helvetica").fontSize(8).text(
        "Indicative quotation. VAT, import duties and customs charges are excluded unless stated. " +
        "Final charges are confirmed by SAPROLO after review of the shipment and documents.",
        50, y, { width }
      );
      if (quote.admin_notes) {
        doc.moveDown(0.6).fillColor(navy).font("Helvetica-Bold").text("Notes").font("Helvetica").fillColor(muted).text(quote.admin_notes, { width });
      }
      if (acceptUrl) {
        doc.moveDown(0.6).fillColor(navy).font("Helvetica-Bold").text("Accept or decline online").font("Helvetica").fillColor(muted).text(acceptUrl, { width });
      }
      doc.fontSize(7).fillColor("#9fb3d6").text(
        `${company.name} · ${company.warehouseAddress} · ${company.email}`,
        50, 780, { width, align: "center" }
      );
      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}

module.exports = { quotePdf };
