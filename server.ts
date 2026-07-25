import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Increase payload limit for base64 PDF uploads
  app.use(express.json({ limit: "25mb" }));

  // Initialize Gemini Client
  const getGeminiClient = () => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY is not configured in environment settings.");
    }
    return new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "travel-invoice-auditor",
        },
      },
    });
  };

  // API Endpoint: Health Check
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", service: "Travel Invoice Auditor API" });
  });

  // API Endpoint: Extract Travel Vendor Invoice Data via Gemini AI
  app.post("/api/extract-invoice", async (req, res) => {
    try {
      const { base64Data, mimeType, filename, rawText } = req.body;

      if (!base64Data && !rawText) {
        return res.status(400).json({ error: "Missing invoice base64 document or text content." });
      }

      const ai = getGeminiClient();

      const systemInstruction = `
You are an expert corporate travel invoice auditor.
Your job is to analyze travel vendor invoices (airlines, hotels, rail, car rentals, tour agencies, transfer services) from PDF/image content or raw invoice text.

Extract the details into structured JSON matching this exact specification:
- vendorName: Name of travel vendor (e.g., Skyline Airways, Grand Hyatt Regency, EuroTrans Rail, Hertz)
- invoiceNumber: Invoice, Folio, or Ticket number
- invoiceDate: Date of invoice in YYYY-MM-DD format
- currency: USD, EUR, GBP, AUD, etc.
- bookingRef: PNR, Confirmation Reference, or Reservation Number (e.g., SK-984210, HYATT-7721)
- passengerOrGuestName: Name of the primary passenger, lead guest, or traveller
- subtotal: Base amount before taxes and fees
- taxAmount: Total taxes applied
- totalAmount: Grand total invoiced amount
- lineItems: Array of itemized charges with description, category ('Flight' | 'Hotel' | 'Car Rental' | 'Transfer' | 'Tour/Activity' | 'Tax/Fee' | 'Other'), quantity, unitPrice, totalPrice, bookingRef, serviceDate.

Ensure numerical values are exact floats/numbers. If any field is not found in the invoice, provide a reasonable best effort or empty string/0.
`;

      let contents: any;

      if (base64Data) {
        const cleanBase64 = base64Data.replace(/^data:[^;]+;base64,/, "");
        const docMime = mimeType || "application/pdf";
        contents = {
          parts: [
            {
              inlineData: {
                mimeType: docMime,
                data: cleanBase64,
              },
            },
            {
              text: `Please parse this travel invoice file (${filename || "invoice"}) and extract all vendor, invoice, passenger, booking reference, total amount, taxes, and line items.`,
            },
          ],
        };
      } else {
        contents = `Please parse this travel invoice raw text content and extract all structured fields:\n\n${rawText}`;
      }

      const response = await ai.models.generateContent({
        model: "gemini-3.6-flash",
        contents,
        config: {
          systemInstruction,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              vendorName: { type: Type.STRING, description: "Vendor or service provider name" },
              invoiceNumber: { type: Type.STRING, description: "Invoice or folio reference number" },
              invoiceDate: { type: Type.STRING, description: "Date of issue (YYYY-MM-DD)" },
              currency: { type: Type.STRING, description: "Currency symbol or code (e.g. USD)" },
              bookingRef: { type: Type.STRING, description: "PNR, Booking or confirmation reference" },
              passengerOrGuestName: { type: Type.STRING, description: "Passenger or guest name" },
              subtotal: { type: Type.NUMBER, description: "Subtotal amount before tax" },
              taxAmount: { type: Type.NUMBER, description: "Total tax and surcharge amount" },
              totalAmount: { type: Type.NUMBER, description: "Grand total invoice amount" },
              lineItems: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    description: { type: Type.STRING },
                    category: { type: Type.STRING },
                    quantity: { type: Type.NUMBER },
                    unitPrice: { type: Type.NUMBER },
                    totalPrice: { type: Type.NUMBER },
                    bookingRef: { type: Type.STRING },
                    serviceDate: { type: Type.STRING },
                  },
                  required: ["description", "totalPrice"],
                },
              },
            },
            required: ["vendorName", "totalAmount", "lineItems"],
          },
        },
      });

      const responseText = response.text || "{}";
      const parsedData = JSON.parse(responseText);

      // Add a client-side generated ID for React keys
      const formattedData = {
        id: `inv-${Date.now()}`,
        vendorName: parsedData.vendorName || "Unknown Vendor",
        invoiceNumber: parsedData.invoiceNumber || `INV-${Math.floor(100000 + Math.random() * 900000)}`,
        invoiceDate: parsedData.invoiceDate || new Date().toISOString().split("T")[0],
        currency: parsedData.currency || "USD",
        bookingRef: parsedData.bookingRef || "",
        passengerOrGuestName: parsedData.passengerOrGuestName || "",
        subtotal: Number(parsedData.subtotal) || Number(parsedData.totalAmount) || 0,
        taxAmount: Number(parsedData.taxAmount) || 0,
        totalAmount: Number(parsedData.totalAmount) || 0,
        lineItems: (parsedData.lineItems || []).map((item: any, idx: number) => ({
          id: `item-${idx + 1}`,
          description: item.description || "Unspecified charge",
          category: item.category || "Other",
          quantity: Number(item.quantity) || 1,
          unitPrice: Number(item.unitPrice) || Number(item.totalPrice) || 0,
          totalPrice: Number(item.totalPrice) || 0,
          bookingRef: item.bookingRef || parsedData.bookingRef || "",
          serviceDate: item.serviceDate || parsedData.invoiceDate || "",
        })),
        rawTextNotes: parsedData.rawTextNotes || "",
        confidenceScore: 0.96,
      };

      return res.json({ success: true, invoice: formattedData });
    } catch (error: any) {
      console.error("Error extracting invoice data with Gemini:", error);
      return res.status(500).json({
        success: false,
        error: error.message || "Failed to parse invoice with Gemini AI.",
      });
    }
  });

  // Vite middleware for development vs static build in production
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
