// Previous in-app path, which Vue Router keeps in history.state.back.
// null on the tab's first app page (opened directly or from a link) and on the
// server; a reload keeps it. Returns a getter: the state changes with every
// navigation and isn't reactive, so read it when needed (in onMounted or an
// event handler)
export const usePreviousPath = () => {
	const router = useRouter();
	return () => {
		const back = router.options.history.state.back;
		return typeof back === "string" ? back : null;
	};
};
