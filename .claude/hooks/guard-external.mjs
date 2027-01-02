// PreToolUse de conectores de infraestrutura: consultar é livre, alterar pede uma pessoa.
import { decide, readInput } from './lib.mjs';

const tool = readInput().tool_name.split('__').at(-1);
if (/create|delete|update/.test(tool) || !/^(list|get|search|read|generate_typescript)(_|$)/.test(tool)) {
  decide('ask', `${tool} pode alterar um serviço externo. Exige autorização do usuário.`);
}
