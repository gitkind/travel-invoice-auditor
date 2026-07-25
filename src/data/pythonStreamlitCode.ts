export const PYTHON_STREAMLIT_APP_CODE = `import streamlit as st
import pandas as pd
import json
import io
from typing import Dict, Any, List
import google.genai as genai
from google.genai import types

# Set Streamlit Page Config
st.set_page_config(
    page_title="Travel Invoice AI Extractor & Audit",
    page_icon="✈️",
    layout="wide",
    initial_sidebar_state="expanded"
)

# Custom Styling for Discrepancy Highlighting
st.markdown("""
<style>
    .metric-card {
        background-color: #f8fafc;
        border-radius: 8px;
        padding: 16px;
        border-left: 4px solid #3b82f6;
        box-shadow: 0 1px 3px rgba(0,0,0,0.05);
    }
    .discrepancy-card {
        background-color: #fef2f2;
        border-radius: 8px;
        padding: 16px;
        border-left: 4px solid #ef4444;
        margin-bottom: 12px;
    }
    .match-card {
        background-color: #f0fdf4;
        border-radius: 8px;
        padding: 16px;
        border-left: 4px solid #22c55e;
        margin-bottom: 12px;
    }
    .badge-critical {
        background-color: #ef4444;
        color: white;
        padding: 4px 8px;
        border-radius: 4px;
        font-size: 12px;
        font-weight: bold;
    }
    .badge-warning {
        background-color: #f59e0b;
        color: white;
        padding: 4px 8px;
        border-radius: 4px;
        font-size: 12px;
        font-weight: bold;
    }
</style>
""", unsafe_allow_html=True)

# -----------------------------------------------------------------------------
# 1. HELPER FUNCTIONS: GEMINI PDF EXTRACTION & DISCREPANCY AUDITING
# -----------------------------------------------------------------------------

def extract_invoice_data_with_gemini(file_bytes: bytes, mime_type: str, api_key: str) -> Dict[str, Any]:
    """Uses Google Gemini 3.6 Flash model to extract structured travel invoice details from PDF/Image bytes."""
    client = genai.Client(api_key=api_key)
    
    prompt = """
    You are an expert corporate travel auditor. Analyze this travel vendor invoice/voucher PDF or image and extract structured data in exact JSON.
    
    Return JSON matching this schema:
    {
        "vendorName": "Name of airline, hotel, rail, car rental, or tour vendor",
        "invoiceNumber": "Invoice or Folio number",
        "invoiceDate": "YYYY-MM-DD",
        "currency": "USD, EUR, GBP, etc.",
        "bookingRef": "PNR or Confirmation Reference Number",
        "passengerOrGuestName": "Primary passenger or lead guest name",
        "subtotal": 0.00,
        "taxAmount": 0.00,
        "totalAmount": 0.00,
        "lineItems": [
            {
                "description": "Description of charge",
                "category": "Flight | Hotel | Car Rental | Transfer | Tour/Activity | Tax/Fee | Other",
                "quantity": 1,
                "unitPrice": 0.00,
                "totalPrice": 0.00
            }
        ]
    }
    Strictly output JSON only.
    """
    
    part = types.Part.from_bytes(data=file_bytes, mime_type=mime_type)
    
    response = client.models.generate_content(
        model="gemini-3.6-flash",
        contents=[part, prompt],
        config=types.GenerateContentConfig(
            response_mime_type="application/json",
            temperature=0.1
        )
    )
    
    return json.loads(response.text)

def compare_invoice_vs_booking_master(invoice: Dict[str, Any], booking_master_df: pd.DataFrame) -> Dict[str, Any]:
    """Compares extracted invoice against Booking Master dataframe to identify discrepancies."""
    booking_ref = (invoice.get("bookingRef") or "").strip().upper()
    vendor_name = (invoice.get("vendorName") or "").strip().lower()
    passenger_name = (invoice.get("passengerOrGuestName") or "").strip().lower()
    line_items = invoice.get("lineItems") or []
    
    # Try finding match by Booking Ref
    matched_rows = pd.DataFrame()
    if booking_ref:
        matched_rows = booking_master_df[
            booking_master_df['bookingRef'].fillna('').astype(str).str.strip().str.upper() == booking_ref
        ]
    
    # Fallback search by Passenger Name & Vendor
    if matched_rows.empty and passenger_name:
        matched_rows = booking_master_df[
            booking_master_df['passengerName'].fillna('').astype(str).str.strip().str.lower().str.contains(passenger_name, na=False)
        ]
    
    if matched_rows.empty:
        return {
            "status": "UNMATCHED",
            "matched_record": None,
            "discrepancies": [
                {
                    "type": "UNMATCHED_REF",
                    "severity": "critical",
                    "field": "bookingRef",
                    "extracted": booking_ref or "N/A",
                    "expected": "Valid Booking Ref in Master",
                    "variance": float(invoice.get("totalAmount") or 0),
                    "description": f"No matching booking record found in Booking Master for Ref '{booking_ref or 'N/A'}' or Passenger '{invoice.get('passengerOrGuestName') or 'N/A'}'."
                }
            ]
        }
    
    matched = matched_rows.iloc[0].to_dict()
    discrepancies = []
    
    # 1. Compare Total Amount
    inv_total = float(invoice.get("totalAmount") or 0)
    exp_total = float(matched.get("expectedTotalAmount") or 0)
    total_variance = round(inv_total - exp_total, 2)
    
    if abs(total_variance) > 0.01:
        severity = "critical" if total_variance > 0 else "warning"
        discrepancies.append({
            "type": "TOTAL_MISMATCH",
            "severity": severity,
            "field": "Total Amount",
            "extracted": f"\${inv_total:,.2f}",
            "expected": f"\${exp_total:,.2f}",
            "variance": total_variance,
            "description": f"Invoice total (\${inv_total:,.2f}) does not match expected master total (\${exp_total:,.2f}). Variance: {'+' if total_variance > 0 else ''}\${total_variance:,.2f}."
        })
        
    # 2. Compare Tax Amount
    inv_tax = float(invoice.get("taxAmount") or 0)
    exp_tax = float(matched.get("expectedTaxAmount") or 0)
    tax_variance = round(inv_tax - exp_tax, 2)
    if abs(tax_variance) > 0.05:
        discrepancies.append({
            "type": "TAX_MISMATCH",
            "severity": "warning",
            "field": "Tax Amount",
            "extracted": f"\${inv_tax:,.2f}",
            "expected": f"\${exp_tax:,.2f}",
            "variance": tax_variance,
            "description": f"Extracted tax (\${inv_tax:,.2f}) differs from expected tax (\${exp_tax:,.2f})."
        })
        
    # 3. Line Items Analysis (Check for unapproved surcharges)
    for item in line_items:
        desc = (item.get("description") or "").lower()
        if any(term in desc for term in ["surcharge", "resort fee", "extra", "penalty", "unapproved", "luggage"]):
            item_price = float(item.get('totalPrice') or 0)
            discrepancies.append({
                "type": "LINE_ITEM_UNRECOGNIZED",
                "severity": "warning",
                "field": f"Line Item: {item.get('description') or 'Fee'}",
                "extracted": f"\${item_price:,.2f}",
                "expected": "\$0.00 (Uncontracted)",
                "variance": item_price,
                "description": f"Potential unapproved fee/surcharge item: '{item.get('description')}' for \${item_price:,.2f}."
            })

    status = "PERFECT_MATCH" if len(discrepancies) == 0 else "DISCREPANCY_FOUND"
    
    return {
        "status": status,
        "matched_record": matched,
        "discrepancies": discrepancies,
        "total_variance": total_variance
    }

# -----------------------------------------------------------------------------
# 2. MAIN STREAMLIT APP LAYOUT & SIDEBAR
# -----------------------------------------------------------------------------

st.title("✈️ Travel Vendor Invoice AI Extractor & Discrepancy Reconciliation")
st.caption("Automated Gemini 3.6 Flash PDF parsing and comparison against Booking Master records")

with st.sidebar:
    st.header("⚙️ Settings & API Config")
    api_key = st.text_input("Gemini API Key", type="password", help="Enter your Gemini API key from Google AI Studio")
    
    st.markdown("---")
    st.subheader("📋 Sample Booking Master")
    
    # Default Sample Booking Master Data
    default_booking_data = [
        {"bookingRef": "SK-984210", "passengerName": "Sarah Jenkins", "vendorName": "Skyline Airways", "category": "Flight", "serviceDate": "2026-08-12", "expectedBaseAmount": 1100.00, "expectedTaxAmount": 100.00, "expectedTotalAmount": 1200.00},
        {"bookingRef": "HYATT-7721", "passengerName": "David Miller", "vendorName": "Grand Hyatt Regency", "category": "Hotel", "serviceDate": "2026-08-15", "expectedBaseAmount": 850.00, "expectedTaxAmount": 102.00, "expectedTotalAmount": 952.00},
        {"bookingRef": "EURO-33019", "passengerName": "Elena Rostova", "vendorName": "EuroTrans Express Rail", "category": "Transfer", "serviceDate": "2026-08-18", "expectedBaseAmount": 240.00, "expectedTaxAmount": 24.00, "expectedTotalAmount": 264.00},
        {"bookingRef": "HERTZ-55102", "passengerName": "Michael Chen", "vendorName": "Hertz Global Mobility", "category": "Car Rental", "serviceDate": "2026-08-20", "expectedBaseAmount": 420.00, "expectedTaxAmount": 50.40, "expectedTotalAmount": 470.40}
    ]
    
    master_df = pd.DataFrame(default_booking_data)
    
    uploaded_master = st.file_uploader("Upload Custom Booking Master (CSV)", type=["csv"])
    if uploaded_master:
        master_df = pd.read_csv(uploaded_master)
        st.success("Uploaded custom Booking Master CSV!")
        
    st.write("Current Booking Master Preview:")
    st.dataframe(master_df[['bookingRef', 'passengerName', 'vendorName', 'expectedTotalAmount']], height=180)

# -----------------------------------------------------------------------------
# 3. FILE UPLOADER & EXTRACTION TRIGGER
# -----------------------------------------------------------------------------

tab_extract, tab_master, tab_guide = st.tabs(["📄 Invoice Extraction & Audit", "📊 Booking Master Table", "ℹ️ How It Works"])

with tab_extract:
    st.subheader("1. Upload Travel Vendor Invoice (PDF / Image / Text)")
    uploaded_file = st.file_uploader("Choose a PDF, Image, or Text invoice...", type=["pdf", "png", "jpg", "jpeg", "txt"])

    if uploaded_file is not None:
        file_bytes = uploaded_file.read()
        mime_type = uploaded_file.type or ("application/pdf" if uploaded_file.name.endswith(".pdf") else "image/png")
        
        st.info(f"File uploaded: **{uploaded_file.name}** ({len(file_bytes)/1024:.1f} KB)")
        
        if st.button("🚀 Process Invoice & Audit Discrepancies", type="primary"):
            if not api_key:
                st.error("Please enter a valid Gemini API Key in the sidebar.")
            else:
                with st.spinner("Analyzing PDF with Gemini AI and comparing against Booking Master..."):
                    try:
                        extracted = extract_invoice_data_with_gemini(file_bytes, mime_type, api_key)
                        reconciliation = compare_invoice_vs_booking_master(extracted, master_df)
                        
                        st.session_state['last_extracted'] = extracted
                        st.session_state['last_reconciliation'] = reconciliation
                        st.success("Extraction & Audit complete!")
                    except Exception as e:
                        st.error(f"Error processing invoice: {str(e)}")

    # Display Results if Available
    if 'last_extracted' in st.session_state and 'last_reconciliation' in st.session_state:
        extracted = st.session_state['last_extracted']
        recon = st.session_state['last_reconciliation']
        
        st.markdown("---")
        st.subheader("2. Discrepancy Audit & Comparison Report")
        
        # Top KPI Metrics
        col1, col2, col3, col4 = st.columns(4)
        
        inv_total = extracted.get("totalAmount", 0)
        matched_rec = recon.get("matched_record")
        exp_total = matched_rec.get("expectedTotalAmount", 0) if matched_rec else 0
        variance = recon.get("total_variance", 0)
        
        col1.metric("Invoiced Total", f"\${inv_total:,.2f}")
        col2.metric("Booking Master Expected", f"\${exp_total:,.2f}")
        col3.metric("Variance ($)", f"\${variance:+,.2f}", delta_color="inverse")
        
        status = recon.get("status")
        if status == "PERFECT_MATCH":
            col4.success("✅ EXACT MATCH")
        elif status == "DISCREPANCY_FOUND":
            col4.error("🚨 DISCREPANCY DETECTED")
        else:
            col4.warning("❓ UNMATCHED REF")
            
        # Highlight Discrepancies Box
        st.markdown("#### Discrepancies Summary")
        discrepancies = recon.get("discrepancies", [])
        
        if not discrepancies:
            st.markdown("""
            <div class="match-card">
                <h4 style="color: #166534; margin:0;">✅ Perfect Reconciliation</h4>
                <p style="margin:0;">No price, tax, or line-item discrepancies detected. Invoice matches Booking Master exactly.</p>
            </div>
            """, unsafe_allow_html=True)
        else:
            for disc in discrepancies:
                badge_class = "badge-critical" if disc.get("severity") == "critical" else "badge-warning"
                st.markdown(f"""
                <div class="discrepancy-card">
                    <div style="display:flex; justify-content:space-between; align-items:center;">
                        <strong>Field: {disc.get('field')}</strong>
                        <span class="{badge_class}">{disc.get('severity').upper()}</span>
                    </div>
                    <p style="margin-top:6px; margin-bottom:4px; font-size:15px; color:#991b1b;">
                        <strong>{disc.get('description')}</strong>
                    </p>
                    <small>Invoiced Value: <code>{disc.get('extracted')}</code> | Expected Value: <code>{disc.get('expected')}</code></small>
                </div>
                """, unsafe_allow_html=True)
                
        # Side-by-Side Comparison Matrix
        st.markdown("#### Side-by-Side Comparison")
        comp_data = {
            "Attribute": ["Vendor Name", "Booking Ref / PNR", "Passenger / Guest", "Subtotal", "Tax Amount", "Total Amount"],
            "Extracted Invoice": [
                extracted.get("vendorName"),
                extracted.get("bookingRef"),
                extracted.get("passengerOrGuestName"),
                f"\${extracted.get('subtotal', 0):,.2f}",
                f"\${extracted.get('taxAmount', 0):,.2f}",
                f"\${extracted.get('totalAmount', 0):,.2f}"
            ],
            "Booking Master Expected": [
                matched_rec.get("vendorName") if matched_rec else "N/A",
                matched_rec.get("bookingRef") if matched_rec else "N/A",
                matched_rec.get("passengerName") if matched_rec else "N/A",
                f"\${matched_rec.get('expectedBaseAmount', 0):,.2f}" if matched_rec else "N/A",
                f"\${matched_rec.get('expectedTaxAmount', 0):,.2f}" if matched_rec else "N/A",
                f"\${matched_rec.get('expectedTotalAmount', 0):,.2f}" if matched_rec else "N/A"
            ]
        }
        st.table(pd.DataFrame(comp_data))
        
        # Itemized Line Items Table
        st.markdown("#### Extracted Line Items Breakdown")
        items_df = pd.DataFrame(extracted.get("lineItems", []))
        if not items_df.empty:
            st.dataframe(items_df, use_container_width=True)

with tab_master:
    st.subheader("Booking Master Management")
    st.dataframe(master_df, use_container_width=True)
    
    # Download Booking Master Template CSV
    csv_bytes = master_df.to_csv(index=False).encode('utf-8')
    st.download_button(
        label="📥 Download Booking Master CSV Template",
        data=csv_bytes,
        file_name="booking_master_template.csv",
        mime="text/csv"
    )

with tab_guide:
    st.subheader("How the Travel Vendor Invoice Audit App Works")
    st.markdown("""
    1. **Gemini 3.6 Flash Extraction**: Uses multimodal AI to read PDF invoice files and extract structured JSON (Vendor, Date, Invoice No, Total, Taxes, Passenger Name, Line Items).
    2. **Booking Master Matching**: Matches invoice data against your corporate travel Booking Master by Booking Reference (PNR) or Passenger Name.
    3. **Automated Audit**: Identifies total overcharges, tax miscalculations, and unapproved line item surcharges (resort fees, fuel surcharges, luggage fees).
    """)
`;

export const PYTHON_REQUIREMENTS_TXT = `streamlit>=1.32.0
pandas>=2.0.0
google-genai>=0.1.1
pillow>=10.0.0
`;

export const PYTHON_README_MD = `# Travel Vendor Invoice AI Extractor & Audit (Streamlit)

A Streamlit application that extracts travel vendor invoice details from PDFs using Google Gemini 3.6 Flash AI, compares the extracted data against a corporate 'Booking Master' dataset, and highlights discrepancies.

## Quick Start

1. **Install Dependencies**:
   \`\`\`bash
   pip install -r requirements.txt
   \`\`\`

2. **Get Gemini API Key**:
   Get a free Gemini API key from [Google AI Studio](https://aistudio.google.com/).

3. **Run Streamlit App**:
   \`\`\`bash
   streamlit run app.py
   \`\`\`

4. **Features**:
   - 📄 PDF & Image Travel Invoice extraction (Vendor, PNR, Total, Line Items).
   - 📊 CSV Booking Master lookup.
   - 🚨 Automated Discrepancy Highlighting (Overcharges, unexpected fees, tax mismatches).
`;
