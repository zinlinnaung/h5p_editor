export default function Toolbar({ addInteraction, disabled }) {
  return (
    <div style={{ display: "flex", gap: 10, margin: "10px 0" }}>
      <button
        disabled={disabled}
        onClick={() => addInteraction("single-choice")}
      >
        Single Choice
      </button>
      <button
        disabled={disabled}
        onClick={() => addInteraction("multiple-choice")}
      >
        Multiple Choice
      </button>
      <button disabled={disabled} onClick={() => addInteraction("link")}>
        Link
      </button>
      <button disabled={disabled} onClick={() => addInteraction("note")}>
        Note
      </button>
    </div>
  );
}
