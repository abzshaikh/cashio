import { useState } from 'react';
import {
  Controller,
  type Control,
  type ControllerFieldState,
  type ControllerRenderProps,
  type FieldValues,
  type Path,
} from 'react-hook-form';
import InputAdornment from '@mui/material/InputAdornment';
import TextField, { type TextFieldProps } from '@mui/material/TextField';
import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import { IconAction } from '../IconAction';
import { useFieldError } from './useFieldError';

type FieldProps = { label: string } & Omit<TextFieldProps, 'name' | 'defaultValue' | 'label'>;

type Props<T extends FieldValues> = {
  name: Path<T>;
  control: Control<T>;
} & FieldProps;

export function FormTextField<T extends FieldValues>({ name, control, ...rest }: Props<T>) {
  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState, formState }) => (
        <TextInput field={field} fieldState={fieldState} submitCount={formState.submitCount} {...rest} />
      )}
    />
  );
}

function TextInput<T extends FieldValues>({
  field,
  fieldState,
  submitCount,
  type,
  helperText,
  slotProps,
  ...rest
}: FieldProps & {
  field: ControllerRenderProps<T, Path<T>>;
  fieldState: ControllerFieldState;
  submitCount: number;
}) {
  const [revealed, setRevealed] = useState(false);
  const { message, onEdit, onLeave } = useFieldError(fieldState.error, submitCount);
  const isPassword = type === 'password';

  return (
    <TextField
      {...rest}
      name={field.name}
      inputRef={field.ref}
      value={field.value ?? ''}
      onChange={(event) => {
        onEdit();
        field.onChange(event);
      }}
      // A number field starts at 0; selecting it means typing replaces it.
      onFocus={type === 'number' ? (event) => event.target.select() : undefined}
      onBlur={() => {
        onLeave();
        field.onBlur();
      }}
      type={isPassword && revealed ? 'text' : type}
      fullWidth
      error={Boolean(message)}
      helperText={message ?? helperText}
      slotProps={{
        ...slotProps,
        ...(type === 'number' ? { htmlInput: { inputMode: 'decimal', step: 'any' } } : {}),
        ...(isPassword
          ? {
              input: {
                endAdornment: (
                  <InputAdornment position="end" sx={{ mr: -1.5 }}>
                    <IconAction
                      label={revealed ? 'Hide password' : 'Show password'}
                      size="small"
                      onClick={() => setRevealed((prev) => !prev)}
                    >
                      {revealed ? (
                        <VisibilityOffOutlinedIcon fontSize="small" />
                      ) : (
                        <VisibilityOutlinedIcon fontSize="small" />
                      )}
                    </IconAction>
                  </InputAdornment>
                ),
              },
            }
          : {}),
      }}
    />
  );
}
