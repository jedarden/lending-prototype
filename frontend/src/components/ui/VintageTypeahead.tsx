import { useState, useRef, useEffect } from 'react';

interface VintageTypeaheadProps {
  vintages: string[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}

export function VintageTypeahead({
  vintages,
  value,
  onChange,
  placeholder = 'Search or select vintage...',
  className = ''
}: VintageTypeaheadProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Filter vintages based on search term
  const filteredVintages = searchTerm
    ? vintages.filter(vintage =>
        vintage.toLowerCase().includes(searchTerm.toLowerCase())
      )
    : vintages;

  // Display value in input
  const displayValue = value || searchTerm;

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setSearchTerm('');
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [isOpen]);

  // Scroll highlighted item into view
  useEffect(() => {
    if (highlightedIndex >= 0 && listRef.current) {
      const highlightedElement = listRef.current.children[highlightedIndex] as HTMLElement;
      if (highlightedElement) {
        highlightedElement.scrollIntoView({ block: 'nearest' });
      }
    }
  }, [highlightedIndex]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    setSearchTerm(newValue);
    setIsOpen(true);
    setHighlightedIndex(-1);

    // If search term is cleared, reset selection
    if (!newValue) {
      onChange('');
    }
  };

  const handleInputFocus = () => {
    setIsOpen(true);
  };

  const handleSelect = (vintage: string) => {
    onChange(vintage);
    setSearchTerm('');
    setIsOpen(false);
    setHighlightedIndex(-1);
    inputRef.current?.blur();
  };

  const handleClear = () => {
    onChange('');
    setSearchTerm('');
    setIsOpen(false);
    setHighlightedIndex(-1);
    inputRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isOpen) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        setIsOpen(true);
        e.preventDefault();
      }
      return;
    }

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setHighlightedIndex(prev =>
          prev < filteredVintages.length - 1 ? prev + 1 : prev
        );
        break;
      case 'ArrowUp':
        e.preventDefault();
        setHighlightedIndex(prev => (prev > 0 ? prev - 1 : -1));
        break;
      case 'Enter':
        e.preventDefault();
        if (highlightedIndex >= 0 && highlightedIndex < filteredVintages.length) {
          handleSelect(filteredVintages[highlightedIndex]);
        } else if (filteredVintages.length === 1) {
          // Auto-select if only one match
          handleSelect(filteredVintages[0]);
        }
        break;
      case 'Escape':
        e.preventDefault();
        setIsOpen(false);
        setSearchTerm('');
        setHighlightedIndex(-1);
        inputRef.current?.blur();
        break;
      case 'Tab':
        setIsOpen(false);
        setSearchTerm('');
        break;
    }
  };

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <div className="relative">
        <input
          ref={inputRef}
          type="text"
          role="combobox"
          aria-expanded={isOpen}
          aria-controls="vintage-listbox"
          aria-autocomplete="list"
          aria-activedescendant={
            highlightedIndex >= 0 ? `vintage-option-${highlightedIndex}` : undefined
          }
          value={displayValue}
          onChange={handleInputChange}
          onFocus={handleInputFocus}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className="w-full md:w-64 px-3 py-2.5 pr-20 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 min-h-[44px]"
        />
        <div className="absolute inset-y-0 right-0 flex items-center pr-2 pointer-events-none">
          {value && (
            <button
              type="button"
              onClick={handleClear}
              className="pointer-events-auto mr-1 p-1 text-gray-400 hover:text-gray-600 focus:outline-none"
              aria-label="Clear selection"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
          <svg
            className={`w-5 h-5 text-gray-400 transition-transform ${isOpen ? 'transform rotate-180' : ''}`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </div>

      {isOpen && filteredVintages.length > 0 && (
        <ul
          ref={listRef}
          id="vintage-listbox"
          role="listbox"
          className="absolute z-10 w-full md:w-64 mt-1 max-h-60 overflow-auto bg-white border border-gray-300 rounded-md shadow-lg"
        >
          {/* Manual Input option */}
          <li
            id="vintage-option-manual"
            role="option"
            aria-selected={value === ''}
            onClick={() => handleSelect('')}
            className={`px-3 py-2 cursor-pointer text-gray-700 hover:bg-blue-50 ${
              value === '' ? 'bg-blue-100 font-medium' : ''
            }`}
          >
            Manual Input (Custom)
          </li>

          {/* Filtered vintages */}
          {filteredVintages.map((vintage, index) => (
            <li
              key={vintage}
              id={`vintage-option-${index}`}
              role="option"
              aria-selected={value === vintage}
              onClick={() => handleSelect(vintage)}
              onMouseEnter={() => setHighlightedIndex(index)}
              className={`px-3 py-2 cursor-pointer ${
                highlightedIndex === index
                  ? 'bg-blue-100'
                  : value === vintage
                  ? 'bg-blue-50 font-medium'
                  : 'hover:bg-gray-50'
              }`}
            >
              {vintage}
            </li>
          ))}
        </ul>
      )}

      {isOpen && searchTerm && filteredVintages.length === 0 && (
        <div className="absolute z-10 w-full md:w-64 mt-1 p-3 bg-white border border-gray-300 rounded-md shadow-lg text-sm text-gray-500">
          No vintages found matching "{searchTerm}"
        </div>
      )}
    </div>
  );
}
