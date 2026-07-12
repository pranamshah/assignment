import { useRef, useState } from 'react';
import LabForm from './components/LabForm.jsx';
import ReportPreview from './components/ReportPreview.jsx';
import { COURSE_PROFILE } from './config.js';
import { generateExperimentDraft, regenerateSection } from './utils/groqApi.js';
import { exportReportToDocx } from './utils/docxExport.js';
import { exportReportToPdf } from './utils/pdfExport.js';

const initialReport = () => ({
  profile: { ...COURSE_PROFILE },
  assessmentLabel: '',
  semester: '',
  coverStyle: 'full-vit',
  sectionLabelStyle: 'bold-sentence',
  crestImage: null,
  experiments: [
    {
      id: crypto.randomUUID(),
      title: '',
      description: '',
      notes: '',
      code: { language: '', content: '' },
      includeTheory: false,
      includeInference: false,
      images: [],
      generated: null,
    },
  ],
});

export default function App() {
  const [report, setReport] = useState(initialReport);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const previewRef = useRef(null);

  const updateExperiment = (id, patch) => {
    setReport((r) => ({
      ...r,
      experiments: r.experiments.map((e) => (e.id === id ? { ...e, ...patch } : e)),
    }));
  };

  const handleGenerate = async () => {
    setBusy(true);
    setError('');
    try {
      for (const exp of report.experiments) {
        const draft = await generateExperimentDraft(exp);
        updateExperiment(exp.id, { generated: draft });
      }
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const handleRegenerate = async (experimentId, sectionKey, instruction) => {
    setBusy(true);
    setError('');
    try {
      const exp = report.experiments.find((e) => e.id === experimentId);
      const result = await regenerateSection(exp, sectionKey, instruction);
      updateExperiment(experimentId, { generated: { ...exp.generated, [sectionKey]: result } });
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const handleDocxExport = async () => {
    setBusy(true);
    setError('');
    try {
      await exportReportToDocx(report);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const handlePdfExport = async () => {
    setError('');
    try {
      await exportReportToPdf(previewRef.current, report.assessmentLabel || 'Lab_Report');
    } catch (e) {
      setError(e.message);
    }
  };

  const hasGenerated = report.experiments.some((e) => e.generated);

  return (
    <div className="min-h-screen bg-gray-100">
      <header className="bg-white border-b border-gray-200 px-6 py-3 flex items-center justify-between sticky top-0 z-10">
        <h1 className="font-bold text-lg text-ink">LabForge</h1>
        <div className="flex gap-2">
          <button
            onClick={handleDocxExport}
            disabled={!hasGenerated || busy}
            className="text-sm border border-gray-300 rounded px-3 py-1.5 hover:bg-gray-50 disabled:opacity-50"
          >
            Download .docx
          </button>
          <button
            onClick={handlePdfExport}
            disabled={!hasGenerated || busy}
            className="text-sm border border-gray-300 rounded px-3 py-1.5 hover:bg-gray-50 disabled:opacity-50"
          >
            Download PDF
          </button>
        </div>
      </header>

      {error && (
        <div className="bg-red-50 text-red-700 text-sm px-6 py-2 border-b border-red-100">{error}</div>
      )}

      <main className="grid grid-cols-2 gap-6 p-6 max-w-[1600px] mx-auto">
        <div>
          <LabForm report={report} setReport={setReport} onGenerate={handleGenerate} busy={busy} />
        </div>
        <div className="bg-gray-200 rounded-lg p-6 overflow-auto max-h-[calc(100vh-100px)]">
          <div ref={previewRef}>
            <ReportPreview report={report} onRegenerate={handleRegenerate} busy={busy} />
          </div>
        </div>
      </main>
    </div>
  );
}
