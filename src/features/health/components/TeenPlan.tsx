import { Checkbox } from '@/ui/Checkbox';
import { Txt } from '@/ui/Txt';

/** Acima do campo de calorias de menores de 18. O app não sugere um valor nessa idade. */
export function NutritionistAdvice() {
  return <Txt variant="small">Recomendamos verificar com um nutricionista quantas calorias você deve consumir por dia e informar o valor aqui.</Txt>;
}

type Props = { checked: boolean; onChange: (checked: boolean) => void };

export function ProfessionalConfirmation(props: Props) {
  return <Checkbox label="Um nutricionista ou médico definiu este plano comigo" {...props} />;
}
