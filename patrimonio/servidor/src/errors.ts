/** Erro que pode ser mostrado à pessoa. Qualquer outro vira "erro interno", sem detalhes. */
export class ApiError extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}
export const fail = (status: number, code: string, message: string): never => { throw new ApiError(status, code, message); };
