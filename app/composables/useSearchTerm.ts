// A username search as it is sent: the input's text once typing pauses
// (term, trimmed) and whether it is long enough to search (ready,
// USER_SEARCH_MIN). Used by useUserSearch (find friends) and
// useGroupInviteSearch (invite people)
// Usage: const { term, ready } = useSearchTerm(search);

// Waits this long after the last key press before it searches
const SEARCH_DELAY = 300;

export const useSearchTerm = (search: Ref<string>) => {
	const term = ref(search.value.trim());
	let timer: ReturnType<typeof setTimeout> | undefined;
	watch(search, (value) => {
		clearTimeout(timer);
		timer = setTimeout(() => (term.value = value.trim()), SEARCH_DELAY);
	});
	onScopeDispose(() => clearTimeout(timer));

	const ready = computed(() => term.value.length >= USER_SEARCH_MIN);
	return { term, ready };
};
