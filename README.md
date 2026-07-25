# Travel Vendor Invoice Extractor & Discrepancy Reconciliation

An intelligent corporate travel auditing application powered by **Google Gemini 3.6 Flash AI** and **React / Streamlit**. Automatically extracts structured invoice details from travel PDFs, receipts, and images, and performs discrepancy audits against corporate Booking Master records.

## Features

- 📄 **Multimodal AI Extraction**: Extracts Vendor Name, Invoice Date, PNR / Booking Ref, Passenger Name, Subtotal, Taxes, and Line Items from PDF / PNG / JPG / TXT files.
- 📊 **Booking Master Database**: Interactive management of corporate travel contracts and expected rates.
- 🚨 **Automated Discrepancy Auditing**: Highlights total price overcharges, tax miscalculations, and unapproved line item surcharges (resort fees, fuel surcharges).
- 💻 **Python Streamlit Source Export**: Includes complete runnable Python Streamlit code with 1-click ZIP export.

## Quick Start (Web Application)

1. **Install Dependencies**:
   ```bash
   npm install
   ```

2. **Configure Environment Variables**:
   Create a `.env` file in the root folder:
   ```env
   GEMINI_API_KEY="YOUR_GEMINI_API_KEY"
   ```

3. **Run Local Server**:
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000` in your web browser.

## Quick Start (Python Streamlit)

1. **Install Python Packages**:
   ```bash
   pip install streamlit pandas google-genai pillow
   ```

2. **Set API Key & Run**:
   ```bash
   export GEMINI_API_KEY="YOUR_GEMINI_API_KEY"
   streamlit run app.py
   ```