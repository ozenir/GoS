/** Erro que pode ser mostrado à pessoa. Qualquer outro vira "erro interno", sem detalhes. */
export class ApiError extends Error {
  status: number;
  code: string;
  /** Segundos até valer a pena tentar de novo. */
  retry?: number;
  constructor(status: number, code: string, message: string, retry?: number) {
    super(message);
    this.status = status;
    this.code = code;
    this.retry = retry;
  }
}
export const fail = (status: number, code: string, message: string): never => { throw new ApiError(status, code, message); };
