import { IconButton, TextField } from '@radix-ui/themes';
import { useEffect, useRef, useState } from 'react';
import { TbSearch, TbX } from 'react-icons/tb';

type SearchFieldProps = {
  onSearch: (query: string) => void;
  placeholder?: string;
  label?: string;
  debounceMs?: number;
  className?: string;
};

export default function SearchField({
  onSearch,
  placeholder = 'Search...',
  label = 'Search',
  debounceMs = 300,
  className,
}: SearchFieldProps) {
  const [ value, setValue ] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      onSearch(value.trim());
    }, debounceMs);

    return () => window.clearTimeout(timeout);
  }, [ value, debounceMs, onSearch ]);

  return (
    <TextField.Root
      ref={inputRef}
      className={className}
      value={value}
      onChange={(e) => setValue(e.target.value)}
      placeholder={placeholder}
      aria-label={label}
    >
      <TextField.Slot>
        <TbSearch aria-hidden />
      </TextField.Slot>

      {value && (
        <TextField.Slot side="right">
          <IconButton
            type="button"
            variant="ghost"
            color="gray"
            size="1"
            radius="full"
            onClick={() => {
              setValue('');
              onSearch('');
              // This button unmounts once the field is empty; keep focus in the field instead of dropping to <body>.
              inputRef.current?.focus();
            }}
            aria-label="Clear search"
          >
            <TbX aria-hidden />
          </IconButton>
        </TextField.Slot>
      )}
    </TextField.Root>
  );
}
