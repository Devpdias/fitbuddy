import { Controller, type Control, type FieldPath, type FieldValues } from 'react-hook-form';
import type { ComponentProps } from 'react';

import { Field } from './Field';

type Props<T extends FieldValues, O> = Omit<ComponentProps<typeof Field>, 'value' | 'error' | 'ref'> & {
  control: Control<T, unknown, O>;
  name: FieldPath<T>;
  /** Transforma o texto digitado, por exemplo para aplicar máscara. */
  mask?: (text: string) => string;
};

export function FormField<T extends FieldValues, O>({ control, name, mask, onChangeText, ...field }: Props<T, O>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field: { ref, value, onChange, onBlur }, fieldState }) => (
        <Field
          {...field}
          ref={ref}
          value={value}
          onBlur={onBlur}
          onChangeText={(text) => {
            onChange(mask ? mask(text) : text);
            onChangeText?.(text);
          }}
          error={fieldState.error?.message}
        />
      )}
    />
  );
}
