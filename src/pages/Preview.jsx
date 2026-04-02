import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '../utils/api';
import { generatePdfHtml } from '../utils/pdfTemplate';

export default function Preview() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [discharge, setDischarge] = useState(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const previewRef = useRef(null);

  useEffect(() => {
    loadDischarge();
  }, [id]);

  const loadDischarge = async () => {
    try {
      setLoading(true);
      const data = await api.getDischarge(id);
      setDischarge(data);
    } catch (err) {
      alert('Failed to load discharge record');
      navigate('/');
    } finally {
      setLoading(false);
    }
  };

  const handleGeneratePdf = async () => {
    if (!discharge) return;
    setGenerating(true);

    try {
      const html = generatePdfHtml(discharge);

      // Dynamic import html2pdf
      const html2pdf = (await import('html2pdf.js')).default;

      // Create a container to hold the HTML
      const container = document.createElement('div');
      container.innerHTML = html;
      container.style.position = 'absolute';
      container.style.left = '-9999px';
      container.style.top = '0';
      container.style.width = '210mm';
      document.body.appendChild(container);

      const opt = {
        margin: 0,
        filename: `Discharge_${discharge.patient_name}_${discharge.patient_code || 'NA'}.pdf`,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: {
          scale: 2,
          useCORS: true,
          letterRendering: true,
          width: 794,  // A4 width in pixels at 96 DPI
        },
        jsPDF: {
          unit: 'mm',
          format: 'a4',
          orientation: 'portrait'
        },
        pagebreak: { mode: ['css', 'legacy'], before: '.page' }
      };

      await html2pdf().set(opt).from(container).save();

      document.body.removeChild(container);
    } catch (err) {
      console.error('PDF generation error:', err);
      alert('Failed to generate PDF: ' + err.message);
    } finally {
      setGenerating(false);
    }
  };

  const handlePrint = () => {
    if (!discharge) return;
    const html = generatePdfHtml(discharge);
    const printWindow = window.open('', '_blank');
    printWindow.document.write(html);
    printWindow.document.close();
    printWindow.onload = () => {
      printWindow.print();
    };
  };

  if (loading) {
    return (
      <>
        <div className="page-header">
          <div><h1>Loading Preview...</h1></div>
        </div>
        <div className="page-body">
          <div className="loading-spinner"><div className="spinner"></div></div>
        </div>
      </>
    );
  }

  if (!discharge) {
    return (
      <>
        <div className="page-header">
          <div><h1>Not Found</h1></div>
        </div>
        <div className="page-body">
          <div className="empty-state">
            <div className="empty-icon">❌</div>
            <h3>Record Not Found</h3>
            <p>The discharge record could not be found.</p>
          </div>
        </div>
      </>
    );
  }

  const previewHtml = generatePdfHtml(discharge);

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Discharge Summary Preview</h1>
          <p>Patient: {discharge.patient_name} | Code: {discharge.patient_code || 'N/A'}</p>
        </div>
        <div className="page-header-actions">
          <button className="btn btn-secondary" onClick={() => navigate('/')}>
            ← Back
          </button>
          <button
            className="btn btn-outline"
            onClick={() => navigate(`/discharge/${id}/edit`)}
          >
            ✏️ Edit
          </button>
        </div>
      </div>

      <div className="page-body">
        <div className="preview-container">
          {/* Action Buttons */}
          <div className="preview-actions">
            <button
              className="btn btn-success btn-lg"
              onClick={handleGeneratePdf}
              disabled={generating}
              id="generate-pdf-btn"
            >
              {generating ? (
                <>
                  <span className="spinner" style={{ width: 20, height: 20, borderWidth: 2 }}></span>
                  Generating PDF...
                </>
              ) : (
                <>📥 Generate PDF</>
              )}
            </button>
            <button
              className="btn btn-primary btn-lg"
              onClick={handlePrint}
              id="print-btn"
            >
              🖨️ Print
            </button>
          </div>

          {/* Preview Paper */}
          <div
            className="preview-paper"
            ref={previewRef}
            dangerouslySetInnerHTML={{ __html: previewHtml }}
            style={{
              padding: '15mm',
              minHeight: '297mm',
            }}
          />
        </div>
      </div>
    </>
  );
}
