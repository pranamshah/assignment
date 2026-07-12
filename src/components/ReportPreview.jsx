import { useState } from 'react';
import { SECTION_LABEL_PRESETS } from '../config.js';

function RegenerateBox({ onRun, busy }) {
  const [instruction, setInstruction] = useState('');
  return (
    <div className="no-export flex gap-2 mt-1 mb-4">
      <input
        className="flex-1 border border-gray-300 rounded px-2 py-1 text-xs font-sans"
        placeholder='e.g. "make this shorter" or "rewrite in past tense"'
        value={instruction}
        onChange={(e) => setInstruction(e.target.value)}
      />
      <button
        disabled={busy || !instruction}
        onClick={() => {
          onRun(instruction);
          setInstruction('');
        }}
        className="text-xs border border-gray-300 rounded px-2 py-1 hover:bg-gray-50 disabled:opacity-50 font-sans"
      >
        Regenerate
      </button>
    </div>
  );
}

function ProcedureBlock({ steps }) {
  let stepNum = 0;
  return (
    <div className="space-y-1">
      {steps.map((step, i) =>
        step.isCommand ? (
          <div key={i} className="pl-8 font-mono text-[11pt]">
            {step.text}
          </div>
        ) : (
          <div key={i} className="flex gap-2">
            <span>{++stepNum}.</span>
            <span>{step.text}</span>
          </div>
        )
      )}
    </div>
  );
}

function CoverPage({ report }) {
  const p = report.profile;
  if (report.coverStyle === 'simple') {
    return (
      <div className="report-page flex flex-col justify-center items-start">
        <p>{p.courseName} ({p.courseCode})</p>
        {report.assessmentLabel && <p className="font-bold uppercase mt-2">{report.assessmentLabel}</p>}
        <p className="mt-6">Name - {p.studentName}</p>
        <p>Reg.no - {p.regNo}</p>
      </div>
    );
  }
  return (
    <div className="report-page flex items-center justify-center">
      <div className="border-2 border-black w-full h-full flex flex-col items-center justify-between p-12 text-center">
        <div className="flex flex-col items-center gap-4 mt-8">
          {report.crestImage && <img src={report.crestImage} alt="crest" className="h-24" />}
          <p className="font-bold uppercase tracking-wide">{p.school}</p>
          <p className="uppercase">B. Tech (ELE){report.semester ? `, ${report.semester}` : ''}</p>
          <p className="font-bold uppercase text-xl mt-6">{p.courseName}</p>
          <p className="uppercase">Course Code: {p.courseCode}</p>
          {report.assessmentLabel && <p className="font-bold uppercase text-2xl mt-8">{report.assessmentLabel}</p>}
        </div>
        <div className="self-start text-left mb-8 space-y-1">
          <p>Name: {p.studentName}</p>
          <p>Reg. No: {p.regNo}</p>
          {p.labSlot && <p>Lab Slot: {p.labSlot}</p>}
        </div>
      </div>
    </div>
  );
}

function ExperimentPage({ experiment, index, labels, onRegenerate, busy }) {
  const g = experiment.generated;
  if (!g) {
    return (
      <div className="report-page">
        <h2 className="font-bold text-lg mb-2">{experiment.title || `Experiment ${index + 1}`}</h2>
        <p className="text-gray-400 italic">Not generated yet — click "Generate report".</p>
      </div>
    );
  }

  return (
    <div className="report-page break-before-page">
      <h2 className="font-bold text-lg mb-3">{experiment.title || `Experiment ${index + 1}`}</h2>

      <p className="mb-1">
        <span className="font-bold">{labels.aim}</span> {g.aim}
      </p>
      <RegenerateBox busy={busy} onRun={(i) => onRegenerate('aim', i)} />

      {experiment.includeTheory && g.theory && (
        <>
          <p className="mb-1">
            <span className="font-bold">{labels.theory}</span> {g.theory}
          </p>
          <RegenerateBox busy={busy} onRun={(i) => onRegenerate('theory', i)} />
        </>
      )}

      {experiment.code?.content ? (
        <>
          <p className="font-bold mb-1">{labels.code}</p>
          <pre className="font-mono text-[11pt] whitespace-pre-wrap bg-gray-50 p-2 mb-2">{experiment.code.content}</pre>
        </>
      ) : (
        <>
          <p className="font-bold mb-1">{labels.procedure}</p>
          <ProcedureBlock steps={g.procedureSteps || []} />
          <RegenerateBox busy={busy} onRun={(i) => onRegenerate('procedureSteps', i)} />
        </>
      )}

      {g.table && (
        <table className="border-collapse border border-black w-full my-3 text-[11pt]">
          <thead>
            <tr>
              {g.table.headers.map((h, i) => (
                <th key={i} className="border border-black px-2 py-1 text-left">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {g.table.rows.map((row, i) => (
              <tr key={i}>
                {row.map((cell, j) => (
                  <td key={j} className="border border-black px-2 py-1">
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {experiment.images.length > 0 && (
        <div className="flex flex-wrap gap-3 my-3 justify-center">
          {experiment.images.map((img) => (
            <div key={img.id} className="text-center" style={{ width: '45%' }}>
              <img src={img.dataUrl} alt="" className="w-full border border-gray-300" />
              {img.caption && <p className="text-[10pt] italic mt-1">{img.caption}</p>}
            </div>
          ))}
        </div>
      )}

      <p className="mb-1 mt-2">
        <span className="font-bold">{labels.result}</span> {g.result}
      </p>
      <RegenerateBox busy={busy} onRun={(i) => onRegenerate('result', i)} />

      {experiment.includeInference && g.inference && (
        <>
          <p className="mb-1">
            <span className="font-bold">{labels.inference}</span> {g.inference}
          </p>
          <RegenerateBox busy={busy} onRun={(i) => onRegenerate('inference', i)} />
        </>
      )}
    </div>
  );
}

export default function ReportPreview({ report, onRegenerate, busy }) {
  const labels = SECTION_LABEL_PRESETS[report.sectionLabelStyle].labels;

  return (
    <div id="report-preview-root" className="flex flex-col items-center gap-4">
      <CoverPage report={report} />
      {report.experiments.map((exp, i) => (
        <ExperimentPage
          key={exp.id}
          experiment={exp}
          index={i}
          labels={labels}
          busy={busy}
          onRegenerate={(sectionKey, instruction) => onRegenerate(exp.id, sectionKey, instruction)}
        />
      ))}
    </div>
  );
}
