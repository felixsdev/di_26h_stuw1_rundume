// The loading state and error message of something a person starts (a form,
// a button): run() sets pending, clears the last error and, when the action
// throws, keeps its message for the page (apiErrorMessage). Resolves true when
// it went through, false on an error.
// Usage:
//   const { run, pending, error } = useAction();
//   const save = () => run(async () => { await updateProfile(changes); await navigateTo("/profile"); });
//   <UiAlert v-if="error" type="error">{{ error }}</UiAlert>
// Several actions on one page: one useAction() each, named after it
//   const { run: runDelete, pending: deleting, error: deleteError } = useAction();

export const useAction = () => {
	const pending = ref(false);
	// Taken now: run() may end after an await, outside the component's setup
	const { t } = useNuxtApp().$i18n;
	const error = ref("");

	const run = async (action: () => Promise<unknown>) => {
		pending.value = true;
		error.value = "";
		try {
			await action();
			return true;
		} catch (caught) {
			error.value = apiErrorMessage(caught, t);
			return false;
		} finally {
			pending.value = false;
		}
	};

	return { run, pending, error };
};
