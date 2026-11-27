// Injection key: true inside <UiFieldGroup>, so its fields skip their own card
import type { InjectionKey } from "vue";
export const FIELD_GROUP: InjectionKey<boolean> = Symbol("field-group");
