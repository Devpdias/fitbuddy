import { Checkbox } from '@/ui/Checkbox';

type Props = { checked: boolean; onChange: (checked: boolean) => void };

export function ProfessionalConfirmation(props: Props) {
  return <Checkbox label="Um nutricionista ou médico definiu este plano comigo" {...props} />;
}
