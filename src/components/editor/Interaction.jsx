import { useState } from "react";

export default function Interaction({
  interaction,
  response,
  onAnswer,
  onClose,
}) {
  const [selectedOptions, setSelectedOptions] = useState(
    Array.isArray(response) ? response : response ? [response] : []
  );

  const handleSingleChoice = (option) => {
    setSelectedOptions([option]);
    onAnswer(interaction.time, option);
  };

  const handleMultipleChoice = (option) => {
    const newSelected = selectedOptions.includes(option)
      ? selectedOptions.filter((item) => item !== option)
      : [...selectedOptions, option];

    setSelectedOptions(newSelected);
    onAnswer(interaction.time, newSelected, true);
  };

  const isSelected = (option) => selectedOptions.includes(option);

  return (
    <div
      style={{
        position: "absolute",
        top: "20%",
        left: "50%",
        transform: "translateX(-50%)",
        background: "white",
        padding: 20,
        border: "2px solid #007acc",
        borderRadius: 8,
        boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
        minWidth: 300,
        maxWidth: 500,
        zIndex: 1000,
      }}
    >
      {/* Header */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 15,
          paddingBottom: 10,
          borderBottom: "1px solid #eee",
        }}
      >
        <h3 style={{ margin: 0, color: "#007acc" }}>
          {interaction.type === "single-choice" && "Single Choice"}
          {interaction.type === "multiple-choice" && "Multiple Choice"}
          {interaction.type === "note" && "Note"}
          {interaction.type === "link" && "Link"}
        </h3>
        <button
          onClick={onClose}
          style={{
            background: "none",
            border: "none",
            fontSize: 18,
            cursor: "pointer",
            color: "#666",
            padding: 5,
          }}
        >
          ×
        </button>
      </div>

      {/* Question Text */}
      <p
        style={{
          marginBottom: 20,
          fontSize: 16,
          lineHeight: 1.4,
          color: "#333",
        }}
      >
        {interaction.text}
      </p>

      {/* Single Choice */}
      {interaction.type === "single-choice" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {interaction.options.map((option, index) => (
            <button
              key={index}
              onClick={() => handleSingleChoice(option)}
              style={{
                padding: "12px 16px",
                border: `2px solid ${isSelected(option) ? "#007acc" : "#ddd"}`,
                background: isSelected(option) ? "#e6f3ff" : "white",
                borderRadius: 6,
                cursor: "pointer",
                fontSize: 14,
                textAlign: "left",
                transition: "all 0.2s ease",
                color: "#333",
              }}
              onMouseEnter={(e) => {
                if (!isSelected(option)) {
                  e.target.style.background = "#f5f5f5";
                  e.target.style.borderColor = "#007acc";
                }
              }}
              onMouseLeave={(e) => {
                if (!isSelected(option)) {
                  e.target.style.background = "white";
                  e.target.style.borderColor = "#ddd";
                }
              }}
            >
              {option}
            </button>
          ))}
        </div>
      )}

      {/* Multiple Choice */}
      {interaction.type === "multiple-choice" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {interaction.options.map((option, index) => (
            <label
              key={index}
              style={{
                display: "flex",
                alignItems: "center",
                padding: "10px 12px",
                border: `2px solid ${isSelected(option) ? "#007acc" : "#ddd"}`,
                background: isSelected(option) ? "#e6f3ff" : "white",
                borderRadius: 6,
                cursor: "pointer",
                transition: "all 0.2s ease",
              }}
            >
              <input
                type="checkbox"
                checked={isSelected(option)}
                onChange={() => handleMultipleChoice(option)}
                style={{
                  marginRight: 12,
                  width: 16,
                  height: 16,
                  cursor: "pointer",
                }}
              />
              <span style={{ fontSize: 14, color: "#333" }}>{option}</span>
            </label>
          ))}

          {/* Submit button for multiple choice */}
          <button
            onClick={onClose}
            style={{
              marginTop: 15,
              padding: "12px 20px",
              background: "#007acc",
              color: "white",
              border: "none",
              borderRadius: 6,
              cursor: "pointer",
              fontSize: 14,
              fontWeight: "bold",
            }}
          >
            Confirm Selection
          </button>
        </div>
      )}

      {/* Note */}
      {interaction.type === "note" && (
        <div
          style={{
            background: "#fff9e6",
            padding: 15,
            borderRadius: 6,
            border: "1px solid #ffd166",
          }}
        >
          <p style={{ margin: 0, color: "#666" }}>{interaction.text}</p>
          <button
            onClick={onClose}
            style={{
              marginTop: 15,
              padding: "8px 16px",
              background: "#ffd166",
              border: "none",
              borderRadius: 4,
              cursor: "pointer",
              fontSize: 14,
            }}
          >
            Close Note
          </button>
        </div>
      )}

      {/* Link */}
      {interaction.type === "link" && (
        <div style={{ textAlign: "center" }}>
          <a
            href={interaction.url}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: "inline-block",
              padding: "12px 24px",
              background: "#007acc",
              color: "white",
              textDecoration: "none",
              borderRadius: 6,
              fontSize: 14,
              fontWeight: "bold",
              marginBottom: 10,
            }}
          >
            {interaction.text || "Click to open link"}
          </a>
          <div>
            <button
              onClick={onClose}
              style={{
                padding: "8px 16px",
                background: "none",
                border: "1px solid #ddd",
                borderRadius: 4,
                cursor: "pointer",
                fontSize: 13,
                color: "#666",
              }}
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Footer */}
      <div
        style={{
          marginTop: 15,
          paddingTop: 10,
          borderTop: "1px solid #eee",
          fontSize: 12,
          color: "#999",
          textAlign: "center",
        }}
      >
        Appears at {interaction.time.toFixed(1)}s
      </div>
    </div>
  );
}
