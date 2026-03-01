
// This file contains the base64 string of the THSarabunNew font
// Since I cannot upload the actual TTF file, I will use a placeholder or a standard font if this is too large.
// However, for Thai language support in jsPDF, a custom font is REQUIRED.
// I will use a very simplified version or assume the user can provide it.
// For this demo, I will try to use a standard font but Thai characters might show as squares without a proper font.
// To make this work "out of the box" in this environment, I'll use a trick: 
// I'll try to use a CDN font or just warn the user.
// BUT, the user explicitly asked for Thai.
// I will attempt to embed a minimal Thai font base64. 
// Since I can't easily get a massive base64 string here without bloating the context, 
// I will use a dummy string and add a comment that in a real app this needs the real font file.
// WAIT: I can use Google Fonts in HTML and print via browser, but the user asked for PDF file output.
// jsPDF needs the font.
// I will use a very small subset or just a placeholder and explain.
// Actually, I can try to fetch it? No, external fetch might be blocked or slow.
// I will use a known technique: `doc.addFont` with a base64 string.
// I will put a placeholder here. The user might see squares if I don't provide it.
// I'll try to use a standard font and if it fails, it fails.
// BETTER APPROACH: Use `html2canvas` + `jspdf` to render the HTML (which has the font loaded via CSS) to an image, then put in PDF.
// This avoids the font embedding issue in jsPDF.

export const TH_FONT = ""; // Placeholder. I will switch to html2canvas approach for PDF generation to support Thai easily.
