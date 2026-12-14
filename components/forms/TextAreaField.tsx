import styles from "./AuthForm.module.css";

// One labelled multi-line text box with a character counter.
export default function TextAreaField({
  id,
  label,
  value,
  onChange,
  error,
  placeholder,
  maxLength,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  placeholder?: string;
  maxLength: number;
}) {
  return (
    <div className={styles.field}>
      <label htmlFor={id} className={styles.label}>
        {label}
      </label>
      <textarea
        id={id}
        name={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className={`${styles.input} ${styles.textarea} ${
          error ? styles.inputError : ""
        }`}
      />
      <p className={styles.counter}>
        {value.length} / {maxLength}
      </p>
      {error && (
        <p id={`${id}-error`} className={styles.fieldError}>
          {error}
        </p>
      )}
    </div>
  );
}