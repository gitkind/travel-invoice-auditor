import streamlit as st
import pandas as pd
import json
from typing import Dict, Any
import google.genai as genai
from google.genai import types

st.set_page_config(
    page_title="Travel Invoice AI Extractor & Audit",
    page_icon="✈️",
    layout="wide"
)

st.markdown("""
<style>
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
</style>
""", unsafe_allow_html=True)

def extract_invoice_data_with_gemini(file_bytes: bytes, mime_type: str, api_key: str) -> Dict[str, Any]:
    client = genai.Client(api_key=api_key)
    prompt = """
    You are an expert corporate travel auditor. Analyze this travel vendor invoice/voucher PDF or image and extract structured data in exact JSON.
    Return JSON with fields: vendorName, invoiceNumber, invoiceDate, currency, bookingRef, passengerOrGuestName, subtotal, taxAmount, totalAmount, lineItems.
    """
    part = types.Part.from_bytes(data=file_bytes, mime_type=mime_type)
    response = client.models.generate_content(
        model="gemini-3.6-flash",
        contents=[part, prompt],
        config=types.GenerateContentConfig(response_mime_type="application/json", temperature=0.1)
    )
    return json.loads(response.text)

def compare_invoice_vs_booking_master(invoice: Dict[str, Any], booking_master_df: pd.DataFrame) -> Dict[str, Any]:
    booking_ref = (invoice.get("bookingRef") or "").strip().upper()
    passenger_name = (invoice.get("passengerOrGuestName") or "").strip().lower()
    line_items = invoice.get("lineItems") or []
    
    matched_rows = pd.DataFrame()
    if booking_ref:
        matched_rows = booking_master_df[
            booking_master_df['bookingRef'].fillna('').astype(str).str.strip().str.upper() == booking_ref
        ]
    if matched_rows.empty and passenger_name:
        matched_rows = booking_master_df[
            booking_master_df['passengerName'].fillna('').astype(str).str.strip().str.lower().str.contains(passenger_name, na=False)
        ]
    
    if matched_rows.empty:
        return {
            "status": "UNMATCHED",
            "matched_record": None,
            "discrepancies": [{
                "type": "UNMATCHED_REF",
                "severity": "critical",
                "field": "bookingRef",
                "extracted": booking_ref or "N/A",
                "expected": "Valid Booking Ref in Master",
                "variance": float(invoice.get("totalAmount") or 0),
                "description": f"No matching booking record found in Booking Master for Ref '{booking_ref or 'N/A'}'."
            }],
            "total_variance": float(invoice.get("totalAmount") or 0)
        }
        
    matched = matched_rows.iloc[0].to_dict()
    discrepancies = []
    
    inv_total = float(invoice.get("totalAmount") or 0)
    exp_total = float(matched.get("expectedTotalAmount") or 0)
    total_variance = round(inv_total - exp_total, 2)
    
    if abs(total_variance) > 0.01:
        severity = "critical" if total_variance > 0 else "warning"
        discrepancies.append({
            "type": "TOTAL_MISMATCH",
            "severity": severity,
            "field": "Total Amount",
            "extracted": f"${inv_total:,.2f}",
            "expected": f"${exp_total:,.2f}",
            "variance": total_variance,
            "description": f"Invoice total (${inv_total:,.2f}) does not match expected master total (${exp_total:,.2f}). Variance: {'+' if total_variance > 0 else ''}${total_variance:,.2f}."
        })
        
    for item in line_items:
        desc = (item.get("description") or "").lower()
        if any(term in desc for term in ["surcharge", "resort fee", "extra", "penalty", "unapproved", "luggage"]):
            item_price = float(item.get('totalPrice') or 0)
            discrepancies.append({
                "type": "LINE_ITEM_UNRECOGNIZED",
                "severity": "warning",
                "field": f"Line Item: {item.get('description') or 'Fee'}",
                "extracted": f"${item_price:,.2f}",
                "expected": "$0.00 (Uncontracted)",
                "variance": item_price,
                "description": f"Potential unapproved fee/surcharge item: '{item.get('description')}' for ${item_price:,.2f}."
            })

    status = "PERFECT_MATCH" if len(discrepancies) == 0 else "DISCREPANCY_FOUND"
    return {"status": status, "matched_record": matched, "discrepancies": discrepancies, "total_variance": total_variance}

st.title("✈️ Travel Vendor Invoice AI Extractor & Discrepancy Reconciliation")

with st.sidebar:
    st.header("⚙️ Config")
    api_key = st.text_input("Gemini API Key", type="password")
    
    default_data = [
        {"bookingRef": "SK-984210", "passengerName": "Sarah Jenkins", "vendorName": "Skyline Airways", "category": "Flight", "serviceDate": "2026-08-12", "expectedBaseAmount": 1100.00, "expectedTaxAmount": 100.00, "expectedTotalAmount": 1200.00},
        {"bookingRef": "HYATT-7721", "passengerName": "David Miller", "vendorName": "Grand Hyatt Regency", "category": "Hotel", "serviceDate": "2026-08-15", "expectedBaseAmount": 850.00, "expectedTaxAmount": 102.00, "expectedTotalAmount": 952.00},
        {"bookingRef": "EURO-33019", "passengerName": "Elena Rostova", "vendorName": "EuroTrans Express Rail", "category": "Transfer", "serviceDate": "2026-08-18", "expectedBaseAmount": 240.00, "expectedTaxAmount": 24.00, "expectedTotalAmount": 264.00}
    ]
    master_df = pd.DataFrame(default_data)
    uploaded_master = st.file_uploader("Upload Custom Booking Master (CSV)", type=["csv"])
    if uploaded_master:
        master_df = pd.read_csv(uploaded_master)

uploaded_file = st.file_uploader("Upload Invoice (PDF / Image / TXT)", type=["pdf", "png", "jpg", "jpeg", "txt"])
if uploaded_file is not None:
    file_bytes = uploaded_file.read()
    mime_type = uploaded_file.type or "application/pdf"
    if st.button("🚀 Process Invoice & Audit Discrepancies", type="primary"):
        if not api_key:
            st.error("Please enter a valid Gemini API Key in the sidebar.")
        else:
            with st.spinner("Extracting & Auditing with Gemini AI..."):
                extracted = extract_invoice_data_with_gemini(file_bytes, mime_type, api_key)
                recon = compare_invoice_vs_booking_master(extracted, master_df)
                st.session_state['last_extracted'] = extracted
                st.session_state['last_recon'] = recon

if 'last_extracted' in st.session_state and 'last_recon' in st.session_state:
    extracted = st.session_state['last_extracted']
    recon = st.session_state['last_recon']
    
    st.subheader("Audit Results")
    col1, col2, col3 = st.columns(3)
    col1.metric("Invoiced Total", f"${extracted.get('totalAmount', 0):,.2f}")
    col2.metric("Expected Total", f"${recon.get('matched_record', {}).get('expectedTotalAmount', 0) if recon.get('matched_record') else 0:,.2f}")
    col3.metric("Variance", f"${recon.get('total_variance', 0):+,.2f}")
    
    st.write("Discrepancies:")
    for d in recon.get("discrepancies", []):
        st.error(d.get("description"))
