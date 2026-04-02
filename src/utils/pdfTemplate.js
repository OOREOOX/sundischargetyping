// PDF HTML template - Exact match to SUN Hospital format
// Page 1: Full A4 with content spread to fill the page
// Page 2: Medicine table + signatures (NO HEADER, NO LOGO)

import { SUN_LOGO, CERT_LOGO } from './logoData.js';

function formatDate(dateStr) {
  if (!dateStr) return '';
  try {
    const d = new Date(dateStr);
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const yyyy = d.getFullYear();
    return `${dd}/${mm}/${yyyy}`;
  } catch { return dateStr; }
}

function formatDateShort(dateStr) {
  if (!dateStr) return '';
  try {
    const d = new Date(dateStr);
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const yy = String(d.getFullYear()).slice(2);
    return `${dd}/${mm}/${yy}`;
  } catch { return dateStr; }
}

function formatTime(timeStr) {
  if (!timeStr) return '';
  try {
    const [h, m] = timeStr.split(':');
    const hour = parseInt(h);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const h12 = hour % 12 || 12;
    return `${String(h12).padStart(2, '0')}:${m} ${ampm}`;
  } catch { return timeStr; }
}

export function generatePdfHtml(data) {
  const advice = Array.isArray(data.advice) ? data.advice :
    (data.advice ? JSON.parse(data.advice) : []);
  const medicines = Array.isArray(data.medicines) ? data.medicines :
    (data.medicines ? JSON.parse(data.medicines) : []);
  const followUpLines = (data.follow_up || '').split('\n').filter(l => l.trim());

  const rmoSigImg = data.rmo_signature
    ? `<img src="${data.rmo_signature}" style="height:45px;display:block;margin-bottom:2px;" alt="RMO Sig"/>`
    : '';
  const rmoSigName = data.rmo_signature_name ? `<div style="font-size:9px;">${data.rmo_signature_name}</div>` : '';
  const consultantSigImg = data.consultant_signature
    ? `<img src="${data.consultant_signature}" style="height:45px;display:block;margin-bottom:2px;" alt="Consultant Sig"/>`
    : '';
  const consultantSigName = data.consultant_signature_name
    ? `<div style="font-size:9px;">${data.consultant_signature_name}</div>` : '';

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<style>
  @page {
    size: A4;
    margin: 10mm 15mm 12mm 15mm;
  }

  * { margin: 0; padding: 0; box-sizing: border-box; }

  body {
    font-family: Arial, Helvetica, sans-serif;
    font-size: 11px;
    color: #000;
    line-height: 1.45;
    background: white;
  }

  /* ===== PAGE 1: Full A4 using flex column ===== */
  .page1 {
    width: 100%;
    height: 267mm;
    display: flex;
    flex-direction: column;
    page-break-after: always;
    overflow: hidden;
  }

  .page1-content {
    flex: 1;
    display: flex;
    flex-direction: column;
  }

  /* Space-filling spacer between sections */
  .spacer { flex: 1; }

  /* ===== PAGE 2 ===== */
  .page2 {
    width: 100%;
    display: flex;
    flex-direction: column;
    min-height: 267mm;
  }

  /* ===== HEADER ===== */
  .header-table {
    width: 100%;
    border-collapse: collapse;
    margin-bottom: 4px;
  }
  .header-table td { vertical-align: middle; padding: 0; }
  .logo-left { width: 90px; text-align: left; }
  .logo-left img { width: 88px; height: 70px; object-fit: contain; }
  .logo-right { width: 75px; text-align: right; }
  .logo-right img { width: 72px; height: 72px; object-fit: contain; }
  .header-center { text-align: center; padding: 0 6px; }
  .h-name { font-size: 15px; font-weight: bold; color: #0055A4; text-transform: uppercase; line-height: 1.25; }
  .h-sub { font-size: 10px; color: #0055A4; margin-top: 2px; }
  .h-addr { font-size: 9px; color: #0055A4; margin-top: 1px; }

  /* ===== TITLE ===== */
  .title {
    text-align: center;
    font-size: 14px;
    font-weight: bold;
    text-decoration: underline;
    margin: 10px 0 8px;
    letter-spacing: 1px;
  }

  /* ===== PATIENT INFO TABLE ===== */
  .info-table { width: 100%; border-collapse: collapse; margin-bottom: 2px; }
  .info-table td { padding: 2.5px 0; font-size: 11px; vertical-align: top; }
  .left-col { width: 55%; }
  .right-col { width: 45%; text-align: right; }
  .time-big { font-size: 14px; font-weight: bold; }

  .divider { border: none; border-top: 1px solid #888; margin: 6px 0; }

  /* ===== SECTIONS ===== */
  .sec { margin-bottom: 14px; }
  .sec-label { font-size: 12px; font-weight: bold; line-height: 1.4; }
  .sec-label em { font-style: italic; }
  .sec-label u { text-decoration: underline; }
  .sec-content { font-size: 11px; text-transform: uppercase; line-height: 1.5; }

  .sub-sec { margin-bottom: 13px; }
  .sub-lbl { font-weight: bold; font-size: 11px; }
  .sub-lbl-ul { font-weight: bold; text-decoration: underline; font-size: 11px; text-transform: uppercase; }

  /* ===== ADVICE ===== */
  .adv-label { font-weight: bold; text-decoration: underline; text-transform: uppercase; font-size: 12px; }
  .adv-first { text-transform: uppercase; font-size: 11px; }
  .adv-more { margin-left: 170px; text-transform: uppercase; font-size: 11px; line-height: 1.6; }
  .adv-more::before { content: '• '; font-weight: bold; }

  /* ===== MEDICINE TABLE ===== */
  .med-title { font-weight: bold; font-size: 12px; text-decoration: underline; text-transform: uppercase; margin-bottom: 5px; }
  .med-table { width: 100%; border-collapse: collapse; margin-bottom: 0; font-size: 11px; }
  .med-table th { border: 1.5px solid #000; padding: 6px 4px; text-align: center; font-weight: bold; font-size: 10.5px; }
  .med-table td { border: 1.5px solid #000; padding: 11px 4px; text-align: center; font-size: 11px; text-transform: uppercase; vertical-align: middle; font-weight: bold; }
  .drug-cell { line-height: 1.4; }
  .time-sub { font-size: 10px; font-weight: normal; display: block; margin-top: 3px; }

  /* ===== REVIEW LINE ===== */
  .review { text-align: center; font-size: 19px; font-weight: bold; color: #0055A4; margin: 16px 0 12px; font-style: italic; font-family: 'Times New Roman', serif; }

  /* ===== FOLLOW-UP ===== */
  .fu-title { font-weight: bold; text-decoration: underline; font-size: 11px; margin-bottom: 4px; }
  .fu-list { list-style: disc; padding-left: 22px; font-size: 10px; margin-bottom: 8px; line-height: 1.55; }
  .fu-list li { margin-bottom: 2px; font-weight: bold; }

  /* ===== URGENT / EMERGENCY ===== */
  .urg { font-size: 10px; margin-bottom: 7px; line-height: 1.4; }
  .urg b { font-weight: bold; }
  .urg .ind { padding-left: 18px; }
  .phone { color: #0055A4; font-weight: bold; text-decoration: underline; font-size: 16px; }
  .emg-title { font-weight: bold; font-size: 10px; text-transform: uppercase; margin-bottom: 4px; }
  .emg-list { font-size: 10px; padding-left: 18px; margin-bottom: 10px; line-height: 1.6; }

  /* ===== SIGNATURES BLOCK ===== */
  .sig-block {
    display: table;
    width: 100%;
    margin-top: 10px;
  }
  .sig-block-left, .sig-block-right {
    display: table-cell;
    width: 50%;
    vertical-align: bottom;
    font-size: 9px;
    font-style: italic;
  }
  .sig-block-right { text-align: right; }
  .sig-img-wrap { margin-bottom: 2px; }
  .sig-line { border-top: 1px solid #555; padding-top: 2px; font-size: 9px; font-style: italic; display: inline-block; }
  .sig-line-right { border-top: 1px solid #555; padding-top: 2px; font-size: 9px; font-style: italic; display: inline-block; text-align: right; }

  /* ===== DECLARATION ===== */
  .decl-title { font-weight: bold; font-size: 10px; text-decoration: underline; margin-bottom: 3px; }
  .decl-text { font-size: 10px; line-height: 1.4; margin-bottom: 24px; }

  /* ===== GUARDIAN SIG ROW ===== */
  .gdn-row { display: flex; justify-content: space-between; border-top: 1px solid #999; padding-top: 6px; font-size: 10px; margin-top: 4px; }
  .gdn-row span { flex: 1; text-align: center; }
</style>
</head>
<body>

<!-- ==================== PAGE 1 ==================== -->
<div class="page1">

  <!-- HEADER: Logos + Hospital Name -->
  <table class="header-table">
    <tr>
      <td class="logo-left"><img src="${SUN_LOGO}" alt="SUN Hospital"/></td>
      <td class="header-center">
        <div class="h-name">SUN MULTISPECIALITY HOSPITAL AND DIAGNOSTIC CENTRE</div>
        <div class="h-sub">(A Unit Of Sunrays Life care Private Limited)</div>
        <div class="h-addr">2499/1564/1213K(2)O.T Road,Bazarpara,Uluberia,Howrah-711316</div>
      </td>
      <td class="logo-right"><img src="${CERT_LOGO}" alt="NABH Certified"/></td>
    </tr>
  </table>

  <!-- TITLE -->
  <div class="title">DISCHARGE SUMMARY</div>

  <!-- PATIENT INFO -->
  <table class="info-table">
    <tr>
      <td class="left-col">Patient Code : ${data.patient_code || ''}</td>
      <td class="right-col">Bed No : ${data.bed_number || ''}</td>
    </tr>
    <tr>
      <td class="left-col">Name Of Patient : ${(data.patient_name || '').toUpperCase()}</td>
      <td class="right-col">Sex : ${data.sex || ''},&nbsp; Age : ${data.age || ''}</td>
    </tr>
    <tr>
      <td class="left-col">Admission Date : ${formatDate(data.admission_date)}</td>
      <td class="right-col">OT Date : ${formatDateShort(data.ot_date)}</td>
    </tr>
    <tr>
      <td class="left-col">Admission Times &nbsp;: &nbsp;<span class="time-big">${formatTime(data.admission_time)}</span></td>
      <td class="right-col">Discharge Date : ${formatDate(data.discharge_date)}</td>
    </tr>
    <tr>
      <td class="left-col">Address: ${(data.address || '').toUpperCase()}</td>
      <td class="right-col">Discharge Time : ${formatTime(data.discharge_time)}</td>
    </tr>
    <tr>
      <td class="left-col">Tel. No : ${data.phone || ''}</td>
      <td class="right-col"></td>
    </tr>
    <tr>
      <td colspan="2">Consultant (S) : &nbsp;${(data.consultant_name || '').toUpperCase()}</td>
    </tr>
  </table>

  <hr class="divider"/>

  <!-- Page 1 content area that fills A4 height -->
  <div class="page1-content">

    <!-- FINAL DIAGNOSIS -->
    <div class="sec">
      <div class="sec-label"><em><u>Final Diagnosis</u></em> : &nbsp;<span class="sec-content">${(data.final_diagnosis || '').toUpperCase()}</span></div>
    </div>

    <div class="spacer"></div>

    <!-- CLINICAL SUMMARY -->
    <div class="sec">
      <div class="sec-label"><em><u>Clinical Summary</u></em> :</div>
    </div>

    <div class="spacer"></div>

    <div class="sub-sec">
      <div class="sub-lbl"><u>History</u> : <span class="sec-content">${(data.history || '').toUpperCase()}</span></div>
    </div>

    <div class="spacer"></div>

    <div class="sub-sec">
      <div class="sub-lbl-ul">INVESTIGATION : &nbsp;<span class="sec-content" style="font-weight:normal;">${(data.investigation || '').toUpperCase()}</span></div>
    </div>

    <div class="spacer"></div>

    <div class="sub-sec">
      <div class="sub-lbl-ul">CONDITION AT THE TIME OF DISCHARGE : <span class="sec-content" style="font-weight:bold;">${(data.condition_at_discharge || '').toUpperCase()}</span></div>
    </div>

    <div class="spacer"></div>

    <!-- TREATMENT -->
    <div class="sec">
      <div class="sec-label"><u>TREATMENT</u>: <span class="sec-content" style="font-weight:normal; white-space:pre-wrap;">${(data.treatment || '').toUpperCase()}</span></div>
    </div>

    <div class="spacer"></div>

    <!-- ADVICE ON DISCHARGE -->
    ${advice.length > 0 && advice.some(a => a.trim()) ? `
    <div class="sec">
      <span class="adv-label">ADVISE ON DISCHARGE</span> :
      ${advice.filter(a => a.trim()).length > 0 ? `<span class="adv-first"> • ${advice.filter(a => a.trim())[0].toUpperCase()}</span>` : ''}
      ${advice.filter(a => a.trim()).slice(1).map(a => `<div class="adv-more">${a.toUpperCase()}</div>`).join('')}
    </div>
    ` : '<div class="spacer"></div>'}

  </div><!-- end page1-content -->
</div><!-- end page1 -->

<!-- ==================== PAGE 2 (NO HEADER) ==================== -->
<div class="page2">

  <!-- MEDICINE TABLE -->
  <div class="med-title">MEDICINE:</div>
  <table class="med-table">
    <thead>
      <tr>
        <th style="width:65px;">Tab/Inj.<br/>Etc</th>
        <th style="width:185px;">Drugs in BLOCKS &amp;<br/>Strength</th>
        <th style="width:90px;">Dosage Route</th>
        <th style="width:100px;">Frequency<br/>&amp; Time</th>
        <th style="width:100px;">Relevance<br/>with meal</th>
        <th style="width:75px;">Duration</th>
      </tr>
    </thead>
    <tbody>
      ${medicines.length > 0 ? medicines.map(m => `
      <tr>
        <td>${(m.type || '').toUpperCase()}</td>
        <td class="drug-cell">
          ${(m.drug_name || '').toUpperCase()}${m.strength ? ' (' + m.strength + ')' : ''}
          ${m.time ? '<span class="time-sub">' + m.time.toUpperCase() + '</span>' : ''}
        </td>
        <td>${(m.route || '').toUpperCase()}</td>
        <td>${(m.frequency || '').toUpperCase()}</td>
        <td>${(m.meal || '').toUpperCase()}</td>
        <td>${(m.duration || '').toUpperCase()}</td>
      </tr>
      `).join('') : '<tr><td colspan="6" style="height:60px;"></td></tr>'}
    </tbody>
  </table>

  <!-- REVIEW LINE -->
  <div class="review">${data.review_text || 'Review After 7 Days at OPD/ ER SOS.'}</div>

  <!-- FOLLOW-UP -->
  <div class="fu-title">Follow-Up:</div>
  <ul class="fu-list">
    ${followUpLines.map(line => {
      const c = line.replace(/^[•\-*]\s*/, '').trim();
      return c ? `<li>${c}</li>` : '';
    }).join('')}
  </ul>

  <!-- URGENT CARE -->
  <div class="urg">
    <b>Instructions about when and how to obtain urgent care:</b>
    <div class="ind">In case of Emergency please contact your family Physician and/or Sun HOSPITAL EMERGENCY at Phone No: <span class="phone">9830114858</span></div>
  </div>

  <!-- EMERGENCY SITUATIONS -->
  <div class="emg-title">EMERGENCY SITUATIONS OF DISCHARGED PATIENTS TO SEEK URGENT CARE:</div>
  <div class="emg-list">
    A. Reappearance of previous symptoms.<br/>
    B. Loss of consciousness / fainting attacks / fits.<br/>
    C. Breathlessness.<br/>
    D. Sudden sweating / anxiety / trembling / nervousness.<br/>
    F. High grade fever.<br/>
    G. Weakness of one limb or one half of the body.
  </div>

  <!-- DIGITAL SIGNATURES: RMO on LEFT, Consultant on RIGHT -->
  <table style="width:100%; border-collapse:collapse; margin-top:14px;">
    <tr>
      <td style="width:50%; text-align:left; vertical-align:bottom; padding-right:10px;">
        ${rmoSigImg
          ? `<div style="margin-bottom:3px;">${rmoSigImg}</div>`
          : `<div style="height:50px;"></div>`
        }
        <div style="border-top:1px solid #555; padding-top:3px; font-size:9px; font-style:italic; display:inline-block;">
          ${rmoSigName ? rmoSigName : '(Signature of RMO)'}
        </div>
      </td>
      <td style="width:50%; text-align:right; vertical-align:bottom; padding-left:10px;">
        ${consultantSigImg
          ? `<div style="margin-bottom:3px; text-align:right;">${consultantSigImg}</div>`
          : `<div style="height:50px;"></div>`
        }
        <div style="border-top:1px solid #555; padding-top:3px; font-size:9px; font-style:italic; display:inline-block;">
          ${consultantSigName ? consultantSigName : '(Signature and Name of MO/Consultant)'}
        </div>
      </td>
    </tr>
  </table>

  <!-- DECLARATION -->
  <div style="margin-top:14px;">
    <div class="decl-title">Declaration by Guardian of the patient:</div>
    <div class="decl-text">
      Copy of the above mentioned instruction have been received and understood. Reports, old papers and
      other documents have been received and verified.
    </div>
  </div>

  <!-- GUARDIAN SIGNATURE ROW -->
  <div class="gdn-row">
    <span>Signature</span>
    <span>Name</span>
    <span>Relationship</span>
    <span>Date</span>
  </div>

</div><!-- end page2 -->

</body>
</html>`;
}
