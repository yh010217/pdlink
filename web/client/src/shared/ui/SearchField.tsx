import { useRef } from 'react';
import { IconClose, IconSearch } from './icons';

interface SearchFieldProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  'aria-label': string;
  className?: string;
}

/** 공용 검색 입력칸: 동일한 돋보기 아이콘 + 값이 있을 때 지우기 버튼 제공 */
export function SearchField({
  value,
  onChange,
  placeholder,
  'aria-label': ariaLabel,
  className = '',
}: SearchFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <label className={`search-field ${className}`.trim()}>
      <IconSearch size={16} />
      <input
        ref={inputRef}
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel}
      />
      {value && (
        <button
          type="button"
          className="search-field-clear"
          aria-label="검색어 지우기"
          onClick={() => {
            onChange('');
            inputRef.current?.focus();
          }}
        >
          <IconClose size={14} />
        </button>
      )}
    </label>
  );
}
