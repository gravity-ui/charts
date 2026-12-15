import {validateOpacity} from './opacity';

const barOpacityOptions = {allowNull: true};

export function validateBarOpacity(opacity: number | null | undefined, key: string) {
    validateOpacity(opacity, key, barOpacityOptions);
}
