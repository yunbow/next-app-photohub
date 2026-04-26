"use client";

import MarkdownPreview from "@uiw/react-markdown-preview";

interface MarkdownCaptionProps {
  content: string;
  className?: string;
}

export function MarkdownCaption({ content, className = "" }: MarkdownCaptionProps) {
  return (
    <div className={className}>
      <MarkdownPreview
        source={content}
        style={{
          backgroundColor: "transparent",
          color: "inherit",
          fontSize: "14px",
        }}
        wrapperElement={{
          "data-color-mode": "light",
        }}
      />
    </div>
  );
}
