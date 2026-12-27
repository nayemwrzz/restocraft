"use client";

import { useState } from "react";

export default function CopyButton({ text }: { text: string }) {
  const [label, setLabel] = useState("Copy email");
  const copy = () =>
    navigator.clipboard.writeText(text).then(
      () => setLabel("Copied ✓"),
      () => setLabel("Copy failed, select the address"),
    );
  return (
    <button className="btn line" type="button" onClick={copy}>
      {label}
    </button>
  );
}
