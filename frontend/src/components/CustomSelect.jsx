import { useState, useEffect, useRef, useCallback } from 'react';
import { ChevronDown } from 'lucide-react';

export default function CustomSelect({ value, onChange, options, placeholder, disabled, className = '' }) {
  const [isOpen, setIsOpen] = useState(false);
  const [highlightIdx, setHighlightIdx] = useState(-1);
  const listRef = useRef(null);
  const currentOption = options.find(o => o.value === value);

  useEffect(() => {
    if (!isOpen) return;
    const handler = () => setIsOpen(false);
    window.addEventListener('click', handler);
    return () => window.removeEventListener('click', handler);
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) setHighlightIdx(-1);
  }, [isOpen]);

  const selectOption = useCallback((optValue) => {
    onChange(optValue);
    setIsOpen(false);
  }, [onChange]);

  const handleKeyDown = (e) => {
    if (!isOpen) {
      if (e.key === 'Enter' || e.key === 'ArrowDown') {
        e.preventDefault();
        setIsOpen(true);
      }
      return;
    }
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setHighlightIdx(prev => Math.min(prev + 1, options.length - 1));
        break;
      case 'ArrowUp':
        e.preventDefault();
        setHighlightIdx(prev => Math.max(prev - 1, 0));
        break;
      case 'Enter':
        e.preventDefault();
        if (highlightIdx >= 0 && options[highlightIdx]) {
          selectOption(options[highlightIdx].value);
        }
        break;
      case 'Escape':
        e.preventDefault();
        setIsOpen(false);
        break;
    }
  };

  return (
    <div
      className={`relative w-full ${className}`}
      onClick={e => e.stopPropagation()}
      onKeyDown={handleKeyDown}
    >
      <button
        type="button"
        disabled={disabled}
        onClick={() => setIsOpen(!isOpen)}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        className="w-full flex items-center justify-between px-3 py-2 text-sm rounded-xl bg-white border text-left cursor-pointer transition-all focus:outline-none focus:ring-2 focus:ring-indigo-200 disabled:opacity-50 disabled:cursor-not-allowed"
        style={{ borderColor: '#E2E8F0', color: '#1E1B4B', minHeight: '38px' }}
      >
        <span className="truncate">{currentOption ? currentOption.label : placeholder}</span>
        <ChevronDown size={14} className={`text-slate-400 transition-transform duration-200 shrink-0 ml-1 ${isOpen ? 'rotate-180' : ''}`} />
      </button>
      {isOpen && !disabled && (
        <div
          ref={listRef}
          role="listbox"
          className="absolute z-50 w-full mt-1.5 py-1 bg-white border rounded-xl shadow-lg max-h-60 overflow-y-auto"
          style={{ borderColor: '#E8E5FF' }}
        >
          {options.map((opt, idx) => (
            <button
              key={opt.value}
              type="button"
              role="option"
              aria-selected={opt.value === value}
              onClick={() => selectOption(opt.value)}
              onMouseEnter={() => setHighlightIdx(idx)}
              className="w-full text-left px-3.5 py-2 text-sm transition-all font-medium block truncate cursor-pointer"
              style={{
                color: opt.value === value ? '#4338CA' : '#1E1B4B',
                background: opt.value === value ? '#EEF2FF' : highlightIdx === idx ? '#F8F7FF' : 'transparent',
              }}
            >
              {opt.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
