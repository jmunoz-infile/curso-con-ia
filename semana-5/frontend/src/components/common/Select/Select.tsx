import React from 'react';
import MuiSelect from '@mui/material/Select';
import type { SelectProps as MuiSelectProps } from '@mui/material/Select';
import {
  FormControl,
  FormHelperText,
  InputLabel,
} from '@mui/material';
import type { FormControlProps } from '@mui/material';
import type { FieldError } from 'react-hook-form';

interface SelectProps extends Omit<MuiSelectProps, 'error'> {
  label?: string;
  error?: FieldError;
  fullWidth?: boolean;
  FormControlProps?: Partial<FormControlProps>;
}

export const Select = React.forwardRef<HTMLDivElement, SelectProps>(
  ({ label, error, fullWidth = true, FormControlProps: fcProps, ...props }, _ref) => {
    return (
      <FormControl fullWidth={fullWidth} error={!!error} {...fcProps}>
        {label && <InputLabel>{label}</InputLabel>}
        <MuiSelect {...props} label={label} />
        {error && <FormHelperText>{error.message}</FormHelperText>}
      </FormControl>
    );
  }
);

Select.displayName = 'Select';
