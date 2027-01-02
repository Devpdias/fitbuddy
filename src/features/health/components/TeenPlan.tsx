import { Checkbox } from '@/ui/Checkbox';
import { Txt } from '@/ui/Txt';

/** No lugar do plano próprio enquanto não há um mínimo de calorias definido para menores de 18. */
export function TeenPlanUnavailable() {
  return <Txt variant="small">Metas de calorias para menores de 18 anos ainda não estão disponíveis no app.</Txt>;
}

type Props = { checked: boolean; onChange: (checked: boolean) => void };

export function ProfessionalConfirmation(props: Props) {
  return <Checkbox label="Um nutricionista ou médico definiu este plano comigo" {...props} />;
}
