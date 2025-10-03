import React from "react";
import Draggable from "react-draggable";

export default function DraggableInteraction({
  text,
  id,
  nodeRef,
  updatePosition,
}) {
  return (
    <Draggable
      nodeRef={nodeRef}
      bounds="parent"
      onStop={(e, data) => updatePosition(id, data.x, data.y)}
    >
      <div
        ref={nodeRef}
        style={{
          position: "absolute",
          background: "#007acc",
          color: "white",
          padding: "6px 12px",
          borderRadius: 4,
          cursor: "move",
        }}
      >
        {text}
      </div>
    </Draggable>
  );
}
