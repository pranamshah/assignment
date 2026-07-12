import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  HeadingLevel,
  AlignmentType,
  Table,
  TableRow,
  TableCell,
  ImageRun,
  BorderStyle,
  WidthType,
  PageBreak,
} from 'docx';
import { SECTION_LABEL_PRESETS } from '../config.js';
import { dataUrlToUint8Array, getImageDimensions } from './files.js';

const IMAGE_TARGET_WIDTH = 320; // px, ~half A4 content width

const imageTypeFromDataUrl = (dataUrl) => {
  const match = /^data:image\/(\w+);/.exec(dataUrl);
  const type = match?.[1] || 'png';
  return type === 'jpeg' ? 'jpg' : type;
};

const buildImageRun = async (dataUrl) => {
  const dims = await getImageDimensions(dataUrl);
  const width = IMAGE_TARGET_WIDTH;
  const height = Math.round(width * (dims.height / dims.width || 0.75));
  return new ImageRun({
    data: dataUrlToUint8Array(dataUrl),
    type: imageTypeFromDataUrl(dataUrl),
    transformation: { width, height },
  });
};

const thinBorder = { style: BorderStyle.SINGLE, size: 4, color: '000000' };
const allBorders = { top: thinBorder, bottom: thinBorder, left: thinBorder, right: thinBorder };

const buildCoverChildren = (report) => {
  const p = report.profile;
  if (report.coverStyle === 'simple') {
    const children = [
      new Paragraph({ children: [new TextRun(`${p.courseName} (${p.courseCode})`)], spacing: { after: 200 } }),
    ];
    if (report.assessmentLabel) {
      children.push(
        new Paragraph({
          children: [new TextRun({ text: report.assessmentLabel.toUpperCase(), bold: true })],
          spacing: { after: 400 },
        })
      );
    }
    children.push(new Paragraph({ children: [new TextRun(`Name - ${p.studentName}`)] }));
    children.push(new Paragraph({ children: [new TextRun(`Reg.no - ${p.regNo}`)] }));
    return children;
  }
  return null; // full-vit handled separately (needs async image + table wrapper)
};

const buildFullVitCover = async (report) => {
  const p = report.profile;
  const cellChildren = [];

  if (report.crestImage) {
    cellChildren.push(
      new Paragraph({ alignment: AlignmentType.CENTER, children: [await buildImageRun(report.crestImage)] })
    );
  }
  cellChildren.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 200 },
      children: [new TextRun({ text: p.school.toUpperCase(), bold: true })],
    })
  );
  cellChildren.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [new TextRun(`B. TECH (ELE)${report.semester ? `, ${report.semester.toUpperCase()}` : ''}`)],
    })
  );
  cellChildren.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 300 },
      children: [new TextRun({ text: p.courseName.toUpperCase(), bold: true, size: 32 })],
    })
  );
  cellChildren.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [new TextRun(`COURSE CODE: ${p.courseCode}`)],
    })
  );
  if (report.assessmentLabel) {
    cellChildren.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 400, after: 400 },
        children: [new TextRun({ text: report.assessmentLabel.toUpperCase(), bold: true, size: 36 })],
      })
    );
  }
  cellChildren.push(new Paragraph({ text: '', spacing: { before: 1200 } }));
  cellChildren.push(new Paragraph({ children: [new TextRun(`Name: ${p.studentName}`)] }));
  cellChildren.push(new Paragraph({ children: [new TextRun(`Reg. No: ${p.regNo}`)] }));
  if (p.labSlot) cellChildren.push(new Paragraph({ children: [new TextRun(`Lab Slot: ${p.labSlot}`)] }));

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        children: [
          new TableCell({
            borders: allBorders,
            margins: { top: 400, bottom: 400, left: 400, right: 400 },
            children: cellChildren,
          }),
        ],
      }),
    ],
  });
};

const procedureParagraphs = (steps) => {
  let stepNum = 0;
  return (steps || []).map((step) =>
    step.isCommand
      ? new Paragraph({ indent: { left: 720 }, children: [new TextRun({ text: step.text, font: 'Courier New' })] })
      : new Paragraph({ children: [new TextRun(`${++stepNum}. ${step.text}`)] })
  );
};

const codeParagraphs = (content) =>
  content.split('\n').map((line) => new Paragraph({ children: [new TextRun({ text: line || ' ', font: 'Courier New' })] }));

const buildTable = (table) =>
  new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        children: table.headers.map(
          (h) =>
            new TableCell({
              borders: allBorders,
              children: [new Paragraph({ children: [new TextRun({ text: h, bold: true })] })],
            })
        ),
      }),
      ...table.rows.map(
        (row) =>
          new TableRow({
            children: row.map(
              (cell) =>
                new TableCell({ borders: allBorders, children: [new Paragraph({ children: [new TextRun(cell)] })] })
            ),
          })
      ),
    ],
  });

const buildExperimentChildren = async (experiment, labels) => {
  const g = experiment.generated;
  const children = [];
  children.push(new Paragraph({ text: experiment.title, heading: HeadingLevel.HEADING_2, spacing: { after: 150 } }));

  if (!g) {
    children.push(new Paragraph({ children: [new TextRun({ text: 'Not generated.', italics: true })] }));
    return children;
  }

  children.push(
    new Paragraph({
      spacing: { after: 150 },
      children: [new TextRun({ text: labels.aim, bold: true }), new TextRun(` ${g.aim}`)],
    })
  );

  if (experiment.includeTheory && g.theory) {
    children.push(
      new Paragraph({
        spacing: { after: 150 },
        children: [new TextRun({ text: labels.theory, bold: true }), new TextRun(` ${g.theory}`)],
      })
    );
  }

  if (experiment.code?.content) {
    children.push(new Paragraph({ children: [new TextRun({ text: labels.code, bold: true })], spacing: { after: 80 } }));
    children.push(...codeParagraphs(experiment.code.content));
  } else {
    children.push(new Paragraph({ children: [new TextRun({ text: labels.procedure, bold: true })], spacing: { after: 80 } }));
    children.push(...procedureParagraphs(g.procedureSteps));
  }

  if (g.table) {
    children.push(new Paragraph({ text: '', spacing: { before: 150 } }));
    children.push(buildTable(g.table));
  }

  for (const img of experiment.images) {
    children.push(
      new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 200 }, children: [await buildImageRun(img.dataUrl)] })
    );
    if (img.caption) {
      children.push(
        new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [new TextRun({ text: img.caption, italics: true, size: 20 })],
        })
      );
    }
  }

  children.push(
    new Paragraph({
      spacing: { before: 200, after: 150 },
      children: [new TextRun({ text: labels.result, bold: true }), new TextRun(` ${g.result}`)],
    })
  );

  if (experiment.includeInference && g.inference) {
    children.push(
      new Paragraph({
        children: [new TextRun({ text: labels.inference, bold: true }), new TextRun(` ${g.inference}`)],
      })
    );
  }

  return children;
};

export const exportReportToDocx = async (report) => {
  const labels = SECTION_LABEL_PRESETS[report.sectionLabelStyle].labels;
  const children = [];

  if (report.coverStyle === 'simple') {
    children.push(...buildCoverChildren(report));
  } else {
    children.push(await buildFullVitCover(report));
  }
  children.push(new Paragraph({ children: [new PageBreak()] }));

  for (let i = 0; i < report.experiments.length; i++) {
    if (i > 0) children.push(new Paragraph({ children: [new PageBreak()] }));
    children.push(...(await buildExperimentChildren(report.experiments[i], labels)));
  }

  const doc = new Document({
    sections: [{ children }],
  });

  const blob = await Packer.toBlob(doc);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${report.assessmentLabel || 'Lab_Report'}.docx`.replace(/\s+/g, '_');
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
};
