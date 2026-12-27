type SegmentOption<T extends string> = { value: T; label: string };

export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
  quiet,
}: {
  label: string;
  value: T;
  options: SegmentOption<T>[];
  onChange: (value: T) => void;
  quiet?: boolean;
}) {
  const index = Math.max(0, options.findIndex((option) => option.value === value));
  return (
    <div className="field">
      <span className={quiet ? "sr-only" : "field-label"} id={`${label}-seg`}>{label}</span>
      <div
        className="seg"
        role="radiogroup"
        aria-labelledby={`${label}-seg`}
        style={{ ["--n" as string]: options.length, ["--i" as string]: index }}
      >
        <span className="seg-thumb glass-sheen" aria-hidden="true" />
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={option.value === value}
            className="seg-btn"
            onClick={() => onChange(option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function SliderField({
  label,
  value,
  min,
  max,
  step,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
}) {
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <div className="field">
      <div className="field-line">
        <span className="field-label" id={`${label}-slider`}>{label}</span>
        <span className="field-value">{value}</span>
      </div>
      <input
        className="range"
        type="range"
        aria-labelledby={`${label}-slider`}
        min={min}
        max={max}
        step={step}
        value={value}
        style={{ ["--p" as string]: `${pct}%` }}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </div>
  );
}

export function SwitchField({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <button type="button" role="switch" aria-checked={checked} className="switch" onClick={() => onChange(!checked)}>
      <span className="switch-label">{label}</span>
      <span className="switch-ui" aria-hidden="true">
        <i />
      </span>
    </button>
  );
}
