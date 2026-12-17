import React, { useId } from 'react';

const BASE_FIELD_CLASSES =
  'w-full bg-white border border-[#E4E4E7] rounded-[6px] text-[14px] text-[#18181B] placeholder-[#71717A] shadow-[0_1px_2px_rgba(0,0,0,0.02)] focus:border-[#CC4A33] transition-colors disabled:bg-[#F4F4F5] disabled:text-[#52525B]';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string;
  inputSize?: 'sm' | 'md' | 'lg';
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ label, hint, error, id, inputSize = 'md', className = '', ...props }, ref) => {
    const generatedId = useId();
    const inputId = id || generatedId;
    const sizeClasses =
      inputSize === 'sm'
        ? 'h-8 px-2.5 text-[13px]'
        : inputSize === 'lg'
        ? 'h-11 px-3.5 text-[14px]'
        : 'h-9 px-3 text-[14px]';

    return (
      <div className="space-y-1.5">
        {label && (
          <label htmlFor={inputId} className="block text-[13px] font-medium text-[#18181B]">
            {label}
            {props.required && <span className="text-[#991B1B] ml-0.5">*</span>}
          </label>
        )}
        <input
          ref={ref}
          id={inputId}
          className={`${BASE_FIELD_CLASSES} ${sizeClasses} ${error ? 'border-[#DC2626]' : ''} ${className}`}
          {...props}
        />
        {hint && !error && <p className="text-[12px] text-[#52525B]">{hint}</p>}
        {error && <p className="text-[12px] text-[#991B1B]">{error}</p>}
      </div>
    );
  }
);

Input.displayName = 'Input';

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  hint?: string;
  error?: string;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ label, hint, error, id, className = '', ...props }, ref) => {
    const generatedId = useId();
    const inputId = id || generatedId;

    return (
      <div className="space-y-1.5">
        {label && (
          <label htmlFor={inputId} className="block text-[13px] font-medium text-[#18181B]">
            {label}
            {props.required && <span className="text-[#991B1B] ml-0.5">*</span>}
          </label>
        )}
        <textarea
          ref={ref}
          id={inputId}
          className={`${BASE_FIELD_CLASSES} px-3 py-2 ${error ? 'border-[#DC2626]' : ''} ${className}`}
          {...props}
        />
        {hint && !error && <p className="text-[12px] text-[#52525B]">{hint}</p>}
        {error && <p className="text-[12px] text-[#991B1B]">{error}</p>}
      </div>
    );
  }
);

Textarea.displayName = 'Textarea';

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  hint?: string;
  error?: string;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, hint, error, id, className = '', children, ...props }, ref) => {
    const generatedId = useId();
    const inputId = id || generatedId;

    return (
      <div className="space-y-1.5">
        {label && (
          <label htmlFor={inputId} className="block text-[13px] font-medium text-[#18181B]">
            {label}
            {props.required && <span className="text-[#991B1B] ml-0.5">*</span>}
          </label>
        )}
        <select
          ref={ref}
          id={inputId}
          className={`${BASE_FIELD_CLASSES} h-9 px-2.5 ${error ? 'border-[#DC2626]' : ''} ${className}`}
          {...props}
        >
          {children}
        </select>
        {hint && !error && <p className="text-[12px] text-[#52525B]">{hint}</p>}
        {error && <p className="text-[12px] text-[#991B1B]">{error}</p>}
      </div>
    );
  }
);

Select.displayName = 'Select';
