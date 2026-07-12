const MODEL = 'llama-3.3-70b-versatile';

const callGroq = async ({ system, user, jsonMode = true, maxTokens = 1400 }) => {
  const res = await fetch('/api/ai', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: MODEL,
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
      jsonMode,
      maxTokens,
    }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    if (res.status === 401) throw new Error('No Groq API key configured on the server (set GROQ_API_KEY).');
    if (res.status === 429) throw new Error('Groq rate limit hit — wait a few seconds and retry.');
    throw new Error(err.error || `AI error ${res.status}`);
  }

  const data = await res.json();
  return data.content;
};

const parseJSON = (text) => {
  const cleaned = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start === -1 || end === -1) throw new Error('No JSON in AI response');
  const slice = cleaned.slice(start, end + 1);
  try {
    return JSON.parse(slice);
  } catch {
    const repaired = slice.replace(/,\s*([}\]])/g, '$1');
    return JSON.parse(repaired);
  }
};

const STYLE_RULES = `You write Computer Networks lab report sections in a specific house style. Follow these rules exactly:
- Aim: one sentence, infinitive-led — "To configure X using Y in order to verify Z."
- Theory (only include if asked for): one paragraph, ~80-150 words — define the mechanism, then one line on trade-offs/characteristics.
- Procedure: numbered steps, sub-bullets for specifics. CLI commands must be their own step marked isCommand:true, shown as plain text (no markdown fences, no $ prompts).
- Result: past tense, states what was demonstrated/verified and how (e.g. "confirmed through successful ping tests").
- Inference/Conclusion (only if asked for): evaluative register — use phrases like "however," "trade-off lies in," "offers X but Y," and contrast with related concepts where relevant.

CRITICAL CONSTRAINT: Never invent specific commands, IP addresses, device names, or output values that are not present in the user's notes or code. If a technical specific is needed but missing from the notes, write the literal marker [FILL: description of what's missing] instead of making it up.`;

const RESPONSE_SCHEMA = `Return ONLY valid JSON with this exact shape:
{"aim":"","theory":"","procedureSteps":[{"text":"","isCommand":false}],"result":"","inference":"","table":null}
"table" must be null unless the notes clearly describe a device/IP listing, in which case: {"headers":["Device","IP Address"],"rows":[["",""]]}.`;

export const generateExperimentDraft = async (experiment) => {
  const user = `Lab title: ${experiment.title}
One-line description: ${experiment.description}
Freeform notes on what was actually done:
${experiment.notes || '(none provided)'}

${experiment.code?.content ? `Code used (${experiment.code.language || 'plain text'}):\n${experiment.code.content}` : '(no code)'}

Include a Theory section: ${experiment.includeTheory ? 'yes' : 'no'}
Include an Inference/Conclusion section: ${experiment.includeInference ? 'yes' : 'no'}
If a section is not requested, return an empty string "" for it.

${RESPONSE_SCHEMA}`;

  const text = await callGroq({ system: STYLE_RULES, user, jsonMode: true, maxTokens: 1400 });
  return parseJSON(text);
};

export const regenerateSection = async (experiment, sectionKey, instruction) => {
  const currentValue =
    sectionKey === 'procedureSteps'
      ? JSON.stringify(experiment.generated?.procedureSteps || [])
      : experiment.generated?.[sectionKey] || '';

  const user = `Lab title: ${experiment.title}
Notes: ${experiment.notes || '(none provided)'}
${experiment.code?.content ? `Code:\n${experiment.code.content}` : ''}

Current "${sectionKey}" section:
${currentValue}

Instruction: ${instruction}

Rewrite ONLY the "${sectionKey}" section per the instruction, following the same house style rules. ${
    sectionKey === 'procedureSteps'
      ? 'Return ONLY valid JSON: {"procedureSteps":[{"text":"","isCommand":false}]}'
      : `Return ONLY valid JSON: {"${sectionKey}":""}`
  }`;

  const text = await callGroq({ system: STYLE_RULES, user, jsonMode: true, maxTokens: 700 });
  const parsed = parseJSON(text);
  return sectionKey === 'procedureSteps' ? parsed.procedureSteps : parsed[sectionKey];
};
