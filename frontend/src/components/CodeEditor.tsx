import { useRef, useCallback, useEffect } from 'react';
import Editor, { OnMount } from '@monaco-editor/react';

interface CodeEditorProps {
  value: string;
  onChange: (value: string) => void;
  readOnly?: boolean;
  height?: string;
  onPaste?: () => void;
}

export default function CodeEditor({
  value,
  onChange,
  readOnly = false,
  height = '500px',
  onPaste,
}: CodeEditorProps) {
  const editorRef = useRef<Parameters<OnMount>[0] | null>(null);
  const onPasteRef = useRef(onPaste);

  useEffect(() => {
    onPasteRef.current = onPaste;
  }, [onPaste]);

  const handleEditorDidMount: OnMount = useCallback(
    (editor, _monaco) => {
      editorRef.current = editor;

      // Hook into Monaco's paste command for anti-cheat detection
      // Use ref to avoid stale closure — onPaste changes frequently
      editor.onDidPaste(() => {
        onPasteRef.current?.();
      });
    },
    [] // no deps — runs once on mount, uses ref for latest onPaste
  );

  return (
    <div className="rounded-xl overflow-hidden border border-border-subtle bg-[#0d0d14]">
      <Editor
        height={height}
        defaultLanguage="python"
        language="python"
        theme="vs-dark"
        value={value}
        onChange={(val) => onChange(val || '')}
        onMount={handleEditorDidMount}
        options={{
          readOnly,
          minimap: { enabled: false },
          fontSize: 14,
          fontFamily: "'JetBrains Mono', 'Fira Code', 'Cascadia Code', monospace",
          lineNumbers: 'on',
          roundedSelection: false,
          scrollBeyondLastLine: false,
          automaticLayout: true,
          tabSize: 4,
          wordWrap: 'on',
          padding: { top: 16, bottom: 16 },
          cursorBlinking: 'smooth',
          cursorSmoothCaretAnimation: 'on',
          smoothScrolling: true,
          renderLineHighlight: 'all',
          bracketPairColorization: { enabled: true },
        }}
      />
    </div>
  );
}
