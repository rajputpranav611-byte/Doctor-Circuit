import React, { useRef } from 'react';
import CodeMirror from '@uiw/react-codemirror';
import { cpp } from '@codemirror/lang-cpp';
import { oneDark } from '@codemirror/theme-one-dark';
import { Upload, Copy, Trash2, Code2, Check } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/src/components/ui/button';
import { inspectArduinoFirmware } from '@/src/utils/diagnostics';

export interface FirmwareEditorProps {
  code: string;
  filename: string;
  onChange: (code: string, filename?: string) => void;
  sampleCode?: string;
  sampleFilename?: string;
  height?: string;
  readOnly?: boolean;
  highlightedLine?: number;
}

export function FirmwareEditor({
  code,
  filename,
  onChange,
  sampleCode,
  sampleFilename = 'ldr_light_trigger.ino',
  height = '240px',
  readOnly = false,
  highlightedLine,
}: FirmwareEditorProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [copied, setCopied] = React.useState(false);

  const inspection = React.useMemo(() => inspectArduinoFirmware(code), [code]);

  const handleUploadIno = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onChange(reader.result, file.name);
        toast.success(`Loaded ${file.name}`);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleCopy = async () => {
    if (!code.trim()) return;
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      toast.success('Arduino code copied');
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error('Unable to access clipboard');
    }
  };

  return (
    <div className="overflow-hidden rounded-3xl border border-[var(--dc-bench-border)] bg-[var(--dc-bench-surface)] text-[var(--dc-bench-ink)]">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--dc-bench-border)] px-4 py-3">
        <div className="flex items-center gap-2 min-w-0">
          <Code2 className="h-4 w-4 text-[var(--dc-coral)] shrink-0" />
          <span className="font-mono text-xs font-medium text-[var(--dc-bench-ink)] truncate">
            {filename || 'sketch.ino'}
          </span>
          {highlightedLine && (
            <span className="font-mono text-[11px] text-[var(--dc-coral)] whitespace-nowrap">
              · Line {highlightedLine}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {!readOnly && (
            <>
              <input
                ref={fileInputRef}
                type="file"
                accept=".ino,.cpp,.c,.h,.txt"
                onChange={handleUploadIno}
                className="sr-only"
                aria-label="Upload Arduino .ino file"
              />
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => fileInputRef.current?.click()}
                className="h-8 px-3 text-xs text-[var(--dc-bench-ink)] hover:bg-white/10 hover:text-white"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>Upload .ino</span>
              </Button>
              {sampleCode && (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => onChange(sampleCode, sampleFilename)}
                  className="h-8 px-3 text-xs text-[var(--dc-bench-ink)] hover:bg-white/10 hover:text-white"
                >
                  <span>Load sample</span>
                </Button>
              )}
            </>
          )}
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={handleCopy}
            disabled={!code.trim()}
            aria-label="Copy firmware code"
            className="h-8 px-3 text-xs text-[var(--dc-bench-ink)] hover:bg-white/10 hover:text-white"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
            <span>Copy</span>
          </Button>
          {!readOnly && (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => onChange('', 'sketch.ino')}
              disabled={!code.trim()}
              aria-label="Clear firmware code"
              className="h-8 px-3 text-xs text-[var(--dc-bench-muted)] hover:bg-white/10 hover:text-white"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Clear</span>
            </Button>
          )}
        </div>
      </div>

      {/* CodeMirror surface */}
      <div className="p-2">
        <CodeMirror
          value={code}
          height={height}
          theme={oneDark}
          extensions={[cpp()]}
          editable={!readOnly}
          onChange={(val) => onChange(val)}
          placeholder="// Paste your Arduino .ino code here or upload a file..."
          basicSetup={{
            lineNumbers: true,
            highlightActiveLine: true,
            foldGutter: false,
            autocompletion: true,
          }}
        />
      </div>

      {/* Deterministic pin footer */}
      {code.trim() && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--dc-bench-border)] bg-[var(--dc-bench-bg)] px-4 py-2.5 text-xs text-[var(--dc-bench-muted)] font-mono">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span>
              Analog: {inspection.analogPins.length ? inspection.analogPins.join(', ') : 'none'}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Servo/Digital:{' '}
              {[...inspection.servoPins.map((p) => `D${p}`), ...inspection.digitalPins].join(', ') ||
                'none'}
            </span>
          </div>
          <span className="text-[11px] tabular-nums">
            {inspection.observations.length} deterministic check
            {inspection.observations.length === 1 ? '' : 's'}
          </span>
        </div>
      )}
    </div>
  );
}
