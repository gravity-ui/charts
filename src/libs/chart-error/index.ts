export type ChartErrorArgs = {
    code?: number | string;
    originalError?: Error;
    message?: string;
    /** Key of the message in a translation keyset, so the message can be translated later. */
    messageKey?: string;
    /** Parameters of the message referenced by `messageKey`. */
    messageParams?: Record<string, unknown>;
};

export const CHART_ERROR_CODE = {
    NO_DATA: 'ERR.CK.NO_DATA',
    INVALID_DATA: 'ERR.CK.INVALID_DATA',
    UNKNOWN: 'ERR.CK.UNKNOWN_ERROR',
    INVALID_OPTION_TYPE: 'ERR.CK.INVALID_OPTION_TYPE',
};

export class ChartError extends Error {
    readonly code: number | string;
    readonly isCustomError = true;
    readonly messageKey?: string;
    readonly messageParams?: Record<string, unknown>;

    constructor({
        originalError,
        message,
        code = CHART_ERROR_CODE.UNKNOWN,
        messageKey,
        messageParams,
    }: ChartErrorArgs = {}) {
        super(message);

        this.code = code;
        this.messageKey = messageKey;
        this.messageParams = messageParams;

        if (originalError) {
            this.name = originalError.name;
            this.stack = originalError.stack;
        }
    }
}

export const isCustomError = (error: unknown): error is ChartError => {
    return error instanceof Error && 'isCustomError' in error;
};
