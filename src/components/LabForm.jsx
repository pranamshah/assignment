import ExperimentEditor from './ExperimentEditor.jsx';
import { SECTION_LABEL_PRESETS } from '../config.js';
import { fileToDataUrl } from '../utils/files.js';

const emptyExperiment = () => ({
  id: crypto.randomUUID(),
  title: '',
  description: '',
  notes: '',
  code: { language: '', content: '' },
  includeTheory: false,
  includeInference: false,
  images: [],
  generated: null,
});

export default function LabForm({ report, setReport, onGenerate, busy }) {
  const setField = (patch) => setReport({ ...report, ...patch });

  const setProfileField = (patch) => setReport({ ...report, profile: { ...report.profile, ...patch } });

  const addExperiment = () => setField({ experiments: [...report.experiments, emptyExperiment()] });

  const updateExperiment = (id, next) =>
    setField({ experiments: report.experiments.map((e) => (e.id === id ? next : e)) });

  const removeExperiment = (id) => setField({ experiments: report.experiments.filter((e) => e.id !== id) });

  const handleCrest = async (fileList) => {
    const file = fileList[0];
    if (!file) return;
    setField({ crestImage: await fileToDataUrl(file) });
  };

  return (
    <div className="space-y-6">
      <div className="border border-gray-200 rounded-lg p-4 bg-white space-y-3">
        <h2 className="font-semibold text-ink">Report details</h2>

        <div className="grid grid-cols-2 gap-2">
          <input
            className="border border-gray-300 rounded px-3 py-2 text-sm"
            placeholder="Assessment label (e.g. Assessment 5)"
            value={report.assessmentLabel}
            onChange={(e) => setField({ assessmentLabel: e.target.value })}
          />
          <input
            className="border border-gray-300 rounded px-3 py-2 text-sm"
            placeholder="Semester (e.g. Winter Semester 2025-26)"
            value={report.semester}
            onChange={(e) => setField({ semester: e.target.value })}
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <select
            className="border border-gray-300 rounded px-3 py-2 text-sm"
            value={report.coverStyle}
            onChange={(e) => setField({ coverStyle: e.target.value })}
          >
            <option value="full-vit">Full VIT cover page</option>
            <option value="simple">Simple cover</option>
          </select>
          <select
            className="border border-gray-300 rounded px-3 py-2 text-sm"
            value={report.sectionLabelStyle}
            onChange={(e) => setField({ sectionLabelStyle: e.target.value })}
          >
            {Object.values(SECTION_LABEL_PRESETS).map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>

        {report.coverStyle === 'full-vit' && (
          <div>
            <label className="block text-sm font-medium text-ink mb-1">VIT crest image (optional)</label>
            <input type="file" accept="image/*" onChange={(e) => handleCrest(e.target.files)} className="text-sm" />
          </div>
        )}

        <details className="text-sm">
          <summary className="cursor-pointer text-accent">Student details</summary>
          <div className="grid grid-cols-2 gap-2 mt-2">
            <input
              className="border border-gray-300 rounded px-3 py-2 text-sm"
              placeholder="Course name"
              value={report.profile.courseName}
              onChange={(e) => setProfileField({ courseName: e.target.value })}
            />
            <input
              className="border border-gray-300 rounded px-3 py-2 text-sm"
              placeholder="Course code"
              value={report.profile.courseCode}
              onChange={(e) => setProfileField({ courseCode: e.target.value })}
            />
            <input
              className="border border-gray-300 rounded px-3 py-2 text-sm"
              placeholder="School"
              value={report.profile.school}
              onChange={(e) => setProfileField({ school: e.target.value })}
            />
            <input
              className="border border-gray-300 rounded px-3 py-2 text-sm"
              placeholder="Student name"
              value={report.profile.studentName}
              onChange={(e) => setProfileField({ studentName: e.target.value })}
            />
            <input
              className="border border-gray-300 rounded px-3 py-2 text-sm"
              placeholder="Reg. no"
              value={report.profile.regNo}
              onChange={(e) => setProfileField({ regNo: e.target.value })}
            />
            <input
              className="border border-gray-300 rounded px-3 py-2 text-sm"
              placeholder="Lab slot"
              value={report.profile.labSlot}
              onChange={(e) => setProfileField({ labSlot: e.target.value })}
            />
          </div>
        </details>
      </div>

      <div className="space-y-3">
        {report.experiments.map((exp, i) => (
          <ExperimentEditor
            key={exp.id}
            experiment={exp}
            index={i}
            onChange={(next) => updateExperiment(exp.id, next)}
            onRemove={() => removeExperiment(exp.id)}
          />
        ))}
      </div>

      <div className="flex gap-2">
        <button
          onClick={addExperiment}
          className="border border-gray-300 rounded px-4 py-2 text-sm hover:bg-gray-50"
        >
          + Add experiment
        </button>
        <button
          onClick={onGenerate}
          disabled={busy || report.experiments.length === 0}
          className="bg-accent text-white rounded px-4 py-2 text-sm font-medium disabled:opacity-50"
        >
          {busy ? 'Generating…' : 'Generate report'}
        </button>
      </div>
    </div>
  );
}
