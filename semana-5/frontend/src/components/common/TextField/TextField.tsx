import React from 'react';
import MuiTextField from '@mui/material/TextField';
import type { TextFieldProps as MuiTextFieldProps } from '@mui/material/TextField';
import type { FieldError } from 'react-hook-form';

interface TextFieldProps extends Omit<MuiTextFieldProps, 'error'> {
  error?: FieldError;
  helperText?: string;
}

export const TextField = React.forwardRef<HTMLDivElement, TextFieldProps>(
  ({ error, helperText, ...props }, ref) => {
    return (
      <MuiTextField
        ref={ref}
        error={!!error}
        helperText={error?.message || helperText}
        {...props}
      />
    );
  }
);

TextField.displayName = 'TextField';
