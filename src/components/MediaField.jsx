import { useEffect, useId, useRef, useState } from 'react';
import { mediaSrc, uploadFile, UPLOAD_LIMITS } from '../lib/api.js';

const KINDS = {
  image: { accept: 'image/jpeg,image/png,image/webp,image/gif', noun: 'picture', formats: 'JPG, PNG, WebP or GIF' },
  video: { accept: 'video/mp4,video/quicktime,video/webm', noun: 'video', formats: 'MP4, MOV or WebM' },
};

// Upload several pictures (for example dress code samples). The list of links sits in a hidden
// input called `name` as JSON, so the surrounding uncontrolled form reads it like any other field.
// canAdd={false} only lists and removes the pictures already there (older dress code samples).
export function ImageListField({ name, label, hint, initial = [], max = 6, canAdd = true, onChange }) {
  const k = KINDS.image;
  const inputId = useId();
  const fileRef = useRef(null);
  const [items, setItems] = useState(() => (Array.isArray(initial) ? initial : []));
  const [busy, setBusy] = useState(''); // e.g. "Uploading 2 of 3… 40%"
  const [error, setError] = useState('');
  const first = useRef(true);

  useEffect(() => {
    if (first.current) { first.current = false; return; }
    onChange?.();
  }, [items]); // eslint-disable-line react-hooks/exhaustive-deps

  async function pick(e) {
    const files = [...(e.target.files || [])];
    e.target.value = '';
    if (!files.length) return;
    setError('');
    const room = max - items.length;
    if (files.length > room) setError(`You can add up to ${max} pictures. Only the first ${room} were added.`);
    const chosen = files.slice(0, room);
    for (const [i, file] of chosen.entries()) {
      if (!k.accept.split(',').includes(file.type)) { setError(`Please choose ${k.formats} files.`); continue; }
      if (file.size > UPLOAD_LIMITS.image * 1024 * 1024) { setError(`${file.name} is too large. The limit is ${UPLOAD_LIMITS.image} MB.`); continue; }
      const step = chosen.length > 1 ? `${i + 1} of ${chosen.length} ` : '';
      setBusy(`Uploading ${step}0%`);
      try {
        const url = await uploadFile(file, p => setBusy(`Uploading ${step}${Math.round(p * 100)}%`));
        setItems(list => [...list, url]);
      } catch (err) {
        setError(err.message);
      }
    }
    setBusy('');
  }

  return (
    <div>
      <label htmlFor={inputId}>{label} <span className="opt">(optional)</span></label>
      <input type="hidden" name={name} value={JSON.stringify(items)} />
      <input ref={fileRef} id={inputId} type="file" accept={k.accept} multiple className="sr-only" onChange={pick} disabled={!!busy} />

      <ul className={`m-0 grid list-none gap-2 p-0 ${max <= 2 ? 'grid-cols-3' : 'grid-cols-3 sm:grid-cols-6'}`}>
        {items.map((url, i) => (
          <li key={url} className="relative overflow-hidden rounded-xl border border-line bg-field">
            <img src={mediaSrc(url)} alt={`Dress code sample ${i + 1}`} className="aspect-3/4 w-full object-cover" />
            <button
              type="button" aria-label={`Remove picture ${i + 1}`} onClick={() => setItems(list => list.filter(u => u !== url))}
              className="absolute top-1 right-1 grid size-7 cursor-pointer place-items-center rounded-full border-0 bg-black/60 text-white hover:bg-no"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true" className="size-3.5 fill-none stroke-current stroke-[2.5]"><path d="M6 6l12 12M18 6 6 18" strokeLinecap="round" /></svg>
            </button>
          </li>
        ))}
        {canAdd && items.length < max && (
          <li>
            <button
              type="button" disabled={!!busy} onClick={() => fileRef.current.click()}
              className="flex aspect-3/4 w-full cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-line bg-field p-2 text-center transition-colors hover:border-accent disabled:cursor-wait"
            >
              {busy ? <span className="text-xs font-semibold">{busy}</span> : (
                <>
                  <span className="text-2xl leading-none text-accent">+</span>
                  <span className="text-xs font-semibold text-accent">Add picture</span>
                </>
              )}
            </button>
          </li>
        )}
      </ul>

      {error && <p className="hint text-no!" role="alert">{error}</p>}
      {hint && !error && <p className="hint">{hint}{canAdd && ` ${k.formats}, up to ${UPLOAD_LIMITS.image} MB each, ${max} pictures at most.`}</p>}
    </div>
  );
}

// Upload one picture or video. The stored path sits in a hidden input called `name`,
// so the surrounding uncontrolled form reads it like any other field.
export default function MediaField({ kind, name, label, hint, initial = '', onChange }) {
  const k = KINDS[kind];
  const maxMb = UPLOAD_LIMITS[kind];
  const inputId = useId();
  const fileRef = useRef(null);
  const [value, setValue] = useState(initial);
  const [progress, setProgress] = useState(null); // null = idle, 0–1 while uploading
  const [error, setError] = useState('');
  const first = useRef(true);

  useEffect(() => {
    if (first.current) { first.current = false; return; }
    onChange?.(); // runs after the hidden input holds the new value
  }, [value]); // eslint-disable-line react-hooks/exhaustive-deps

  async function pick(e) {
    const file = e.target.files?.[0];
    e.target.value = ''; // allow choosing the same file again
    if (!file) return;
    setError('');
    if (!k.accept.split(',').includes(file.type)) return setError(`Please choose a ${k.formats} file.`);
    if (file.size > maxMb * 1024 * 1024) return setError(`The file is too large. The limit is ${maxMb} MB.`);
    setProgress(0);
    try {
      setValue(await uploadFile(file, setProgress));
    } catch (err) {
      setError(err.message);
    } finally {
      setProgress(null);
    }
  }

  const uploading = progress != null;
  return (
    <div>
      <label htmlFor={inputId}>{label} <span className="opt">(optional)</span></label>
      <input type="hidden" name={name} value={value} />
      <input ref={fileRef} id={inputId} type="file" accept={k.accept} className="sr-only" onChange={pick} disabled={uploading} />

      {value && !uploading ? (
        <div className="overflow-hidden rounded-xl border border-line bg-field">
          {kind === 'image'
            ? <img src={mediaSrc(value)} alt="" className="aspect-video w-full object-cover" />
            : <video src={mediaSrc(value)} className="aspect-video w-full bg-black object-cover" controls muted playsInline preload="metadata" />}
          <div className="flex flex-wrap gap-2 p-2.5">
            <button type="button" className="btn btn-sm" onClick={() => fileRef.current.click()}>Replace {k.noun}</button>
            <button type="button" className="btn btn-sm btn-danger" onClick={() => setValue('')}>Remove</button>
          </div>
        </div>
      ) : (
        <button
          type="button" disabled={uploading} onClick={() => fileRef.current.click()}
          className="flex w-full cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-line bg-field px-4 py-6 text-center transition-colors hover:border-accent disabled:cursor-wait"
        >
          {uploading ? (
            <>
              <span className="text-sm font-semibold">Uploading… {Math.round(progress * 100)}%</span>
              <span className="mt-1 h-1.5 w-full max-w-48 overflow-hidden rounded-full bg-line">
                <span className="block h-full bg-accent transition-[width]" style={{ width: `${progress * 100}%` }} />
              </span>
            </>
          ) : (
            <>
              <span className="font-semibold text-accent">Upload a {k.noun}</span>
              <span className="text-xs text-muted">{k.formats}, up to {maxMb} MB</span>
            </>
          )}
        </button>
      )}

      {error && <p className="hint text-no!" role="alert">{error}</p>}
      {hint && !error && <p className="hint">{hint}</p>}
    </div>
  );
}
