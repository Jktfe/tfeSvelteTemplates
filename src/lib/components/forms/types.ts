/**
 * Prop shapes for the form fields in this folder.
 *
 * They live here, next to the fields that use them, so a reader who copies the
 * folder has everything it needs. Every field extends BaseFieldProps, which
 * holds the label, error and hint every input shares.
 */

export interface BaseFieldProps {
	/** Form submission key (the control's `name` attribute). Not used for ids. */
	name: string;
	/**
	 * Optional id override for the control. By default each instance derives a
	 * unique id from `$props.id()`, so repeated field names never collide.
	 */
	id?: string;
	label: string;
	value?: any;
	placeholder?: string;
	helpText?: string;
	required?: boolean;
	disabled?: boolean;
	readonly?: boolean;
	error?: string;
	touched?: boolean;
	onblur?: () => void;
	oninput?: (value: any) => void;
}

export interface SelectOption {
	value: string | number;
	label: string;
	disabled?: boolean;
}

/** A file upload input. There is no FileField component yet; the shape is here so
 * one can be added beside the others without touching the shared types. */
export interface FileFieldProps extends BaseFieldProps {
	accept?: string;
	multiple?: boolean;
	maxSize?: number;
	maxFiles?: number;
}

export interface CheckboxFieldProps extends Omit<BaseFieldProps, 'value'> {
	checked?: boolean;
}

export interface CheckboxGroupProps extends Omit<BaseFieldProps, 'value'> {
	options: SelectOption[];
	values?: string[];
	orientation?: 'horizontal' | 'vertical';
	minSelected?: number;
	maxSelected?: number;
}

export interface ColorFieldProps extends BaseFieldProps {
	presetColors?: string[];
	showPresets?: boolean;
}

export interface DateFieldProps extends BaseFieldProps {
	min?: string;
	max?: string;
}

export interface NumberFieldProps extends BaseFieldProps {
	min?: number;
	max?: number;
	step?: number;
}

export interface RadioGroupProps extends BaseFieldProps {
	options: SelectOption[];
	orientation?: 'horizontal' | 'vertical';
}

export interface RangeFieldProps extends BaseFieldProps {
	min: number;
	max: number;
	step?: number;
	showValue?: boolean;
	showMinMax?: boolean;
}

export interface SelectFieldProps extends BaseFieldProps {
	options: SelectOption[];
}

export interface SwitchFieldProps extends Omit<BaseFieldProps, 'value'> {
	checked?: boolean;
}

export interface TextFieldProps extends BaseFieldProps {
	type?: 'text' | 'email' | 'url' | 'tel' | 'password' | 'search';
	maxlength?: number;
	pattern?: string;
	autocomplete?: string;
}

export interface TextareaFieldProps extends BaseFieldProps {
	rows?: number;
	maxlength?: number;
	showCharCount?: boolean;
}

export interface TimeFieldProps extends BaseFieldProps {
	min?: string;
	max?: string;
}
