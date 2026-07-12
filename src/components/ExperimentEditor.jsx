import { fileToDataUrl } from '../utils/files.js';

export default function ExperimentEditor({ experiment, index, onChange, onRemove }) {
  const set = (patch) => onChange({ ...experiment, ...patch });

  const handleImages = async (fileList) => {
    const files = Array.from(fileList);
    const newImages = await Promise.all(
      files.map(async (file) => ({
        id: crypto.randomUUID(),
        dataUrl: await fileToDataUrl(file),
        caption: '',
      }))
    );
    set({ images: [...experiment.images, ...newImages] });
  };

  const updateImage = (id, patch) => {
    set({ images: experiment.images.map((img) => (img.id === id ? { ...img, ...patch } : img)) });
  };

  const removeImage = (id) => {
    set({ images: experiment.images.filter((img) => img.id !== id) });
  };

  return (
    <div className="border border-gray-200 rounded-lg p-4 space-y-3 bg-white">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-ink">Experiment {index + 1}</h3>
        <button onClick={onRemove} className="text-xs text-red-600 hover:underline">
          Remove
        </button>
      </div>

      <input
        className="w-full border border-gray-300 rounded px-3 py-2 text-sm"
        placeholder="Title (e.g. Stop-and-Wait ARQ Simulation)"
        value={experiment.title}
        onChange={(e) => set({ title: e.target.value })}
      />

      <input
        className="w-full border border-gray-300 rounded px-3 py-2 text-sm"
        placeholder="One-line description (AI expands this into the Aim)"
        value={experiment.description}
        onChange={(e) => set({ description: e.target.value })}
      />

      <textarea
        className="w-full border border-gray-300 rounded px-3 py-2 text-sm min-h-[90px]"
        placeholder="Freeform notes — what you actually did, commands run, IPs used, outcomes observed"
        value={experiment.notes}
        onChange={(e) => set({ notes: e.target.value })}
      />

      <div className="grid grid-cols-[120px_1fr] gap-2">
        <input
          className="border border-gray-300 rounded px-2 py-2 text-sm"
          placeholder="language"
          value={experiment.code.language}
          onChange={(e) => set({ code: { ...experiment.code, language: e.target.value } })}
        />
        <textarea
          className="border border-gray-300 rounded px-2 py-2 text-sm font-mono min-h-[70px]"
          placeholder="Paste code here (optional)"
          value={experiment.code.content}
          onChange={(e) => set({ code: { ...experiment.code, content: e.target.value } })}
        />
      </div>

      <div className="flex gap-4 text-sm">
        <label className="flex items-center gap-1.5">
          <input
            type="checkbox"
            checked={experiment.includeTheory}
            onChange={(e) => set({ includeTheory: e.target.checked })}
          />
          Include Theory
        </label>
        <label className="flex items-center gap-1.5">
          <input
            type="checkbox"
            checked={experiment.includeInference}
            onChange={(e) => set({ includeInference: e.target.checked })}
          />
          Include Inference/Conclusion
        </label>
      </div>

      <div>
        <label className="block text-sm font-medium text-ink mb-1">Photos of your work</label>
        <input type="file" accept="image/*" multiple onChange={(e) => handleImages(e.target.files)} className="text-sm" />
        {experiment.images.length > 0 && (
          <div className="grid grid-cols-3 gap-2 mt-2">
            {experiment.images.map((img) => (
              <div key={img.id} className="relative border border-gray-200 rounded overflow-hidden">
                <img src={img.dataUrl} alt="" className="w-full h-20 object-cover" />
                <input
                  className="w-full text-xs px-1 py-0.5 border-t border-gray-200"
                  placeholder="caption"
                  value={img.caption}
                  onChange={(e) => updateImage(img.id, { caption: e.target.value })}
                />
                <button
                  onClick={() => removeImage(img.id)}
                  className="absolute top-0.5 right-0.5 bg-black/60 text-white text-xs rounded px-1"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
