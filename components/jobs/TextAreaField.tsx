export type TextAreaFieldProps = {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  maxLength?: number;
  placeholder?: string;
};

export default function TextAreaField({
  id,
  label,
  value,
  onChange,
  error,
  maxLength,
  placeholder,
}: TextAreaFieldProps) {
  return (
    <div>
      <label htmlFor={id}>{label}</label>

      <textarea
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        maxLength={maxLength}
        placeholder={placeholder}
      />

      {error && <p className="text-red-500">{error}</p>}
    </div>
  );
}