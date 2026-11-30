<script setup lang="ts">
// Onboarding step 1 (logged out): email and password, then on the same
// screen the code (SIGNUP_CODE_LENGTH digits) from the confirmation email,
// which has no link. A right code signs in; the page then goes on to step 2
// (or right away, when Supabase needs no confirmation)
const { signUp, verifySignupCode, resendSignupCode } = useAuth();
const email = ref("");
const password = ref("");
const code = ref("");
const errorMessage = ref("");
const emailSent = ref(false);
const loading = ref(false);

// Seconds until a new code may be sent (Supabase allows one per minute)
const resendIn = ref(0);
let timer: ReturnType<typeof setInterval> | undefined;
const startResendTimer = () => {
	resendIn.value = RESEND_SECONDS;
	clearInterval(timer);
	timer = setInterval(() => {
		resendIn.value -= 1;
		if (resendIn.value <= 0) clearInterval(timer);
	}, 1000);
};
onBeforeUnmount(() => clearInterval(timer));

const register = async () => {
	errorMessage.value = "";
	loading.value = true;
	try {
		// Without a session yet, Supabase sent a confirmation email first
		if (await signUp(email.value, password.value)) {
			emailSent.value = true;
			startResendTimer();
			return;
		}
		// Signed in right away (no confirmation needed): the page goes on
	} catch (error) {
		errorMessage.value = apiErrorMessage(error);
	} finally {
		loading.value = false;
	}
};

const verify = async () => {
	// Also called when the last digit is typed: not twice at once
	if (loading.value) return;
	errorMessage.value = "";
	loading.value = true;
	try {
		// Signed in: the page loads the profile and goes on to step 2
		await verifySignupCode(email.value, code.value);
	} catch (error) {
		errorMessage.value = apiErrorMessage(error);
		code.value = "";
	} finally {
		loading.value = false;
	}
};

const resending = ref(false);
const resent = ref(false);
const resend = async () => {
	errorMessage.value = "";
	resent.value = false;
	resending.value = true;
	try {
		await resendSignupCode(email.value);
		resent.value = true;
		code.value = "";
		startResendTimer();
	} catch (error) {
		errorMessage.value = apiErrorMessage(error);
	} finally {
		resending.value = false;
	}
};

// Typo in the address: back to the form, the password stays
const changeEmail = () => {
	emailSent.value = false;
	code.value = "";
	resent.value = false;
	errorMessage.value = "";
};
</script>

<template>
	<div class="flex flex-1 flex-col gap-4">
		<!-- Back is off while the code is open ("Change" goes back to the form) -->
		<NavSteps
			:step="1"
			:total="ONBOARDING_STEPS"
			back="/onboarding"
			:back-disabled="emailSent"
		/>

		<!-- After signing up: the code from the email -->
		<form
			v-if="emailSent"
			class="flex flex-1 flex-col gap-4"
			@submit.prevent="verify"
		>
			<h1 class="type-title">Check your email</h1>
			<p class="text-base text-muted">
				We sent a {{ SIGNUP_CODE_LENGTH }}-digit code to
				<strong class="text-ink">{{ email }}</strong>.
				<button
					type="button"
					class="cursor-pointer font-bold text-ink underline"
					@click="changeEmail"
				>
					Change
				</button>
			</p>
			<AuthCodeInput
				v-model="code"
				label="Code from the email"
				@complete="verify"
			/>
			<p class="text-sm text-muted" aria-live="polite">
				<template v-if="resent">New code sent. </template>
				No code?
				<span v-if="resendIn > 0">Send again in {{ resendIn }} s</span>
				<button
					v-else
					type="button"
					class="cursor-pointer font-bold text-ink hover:underline active:underline disabled:cursor-default"
					:disabled="resending"
					@click="resend"
				>
					{{ resending ? "Sending..." : "Send again" }}
				</button>
			</p>
			<UiActionBar sticky class="mt-auto">
				<UiAlert v-if="errorMessage" type="error">
					{{ errorMessage }}
				</UiAlert>
				<UiButton
					variant="success"
					class="w-full"
					:disabled="loading || code.length < SIGNUP_CODE_LENGTH"
					type="submit"
				>
					{{ loading ? "Checking..." : "Continue" }}
				</UiButton>
			</UiActionBar>
		</form>

		<form v-else class="flex flex-1 flex-col gap-4" @submit.prevent="register">
			<h1 class="type-title">Create your account</h1>
			<p class="text-base text-muted">
				We'll email you a code to confirm it's you.
			</p>
			<UiFieldGroup>
				<UiInput
					v-model="email"
					label="Email"
					type="email"
					autocomplete="email"
					required
				/>
				<UiInput
					v-model="password"
					label="Password"
					type="password"
					autocomplete="new-password"
					required
				/>
			</UiFieldGroup>
			<AuthPasswordRules :password="password" />
			<UiActionBar sticky class="mt-auto">
				<UiAlert v-if="errorMessage" type="error">
					{{ errorMessage }}
				</UiAlert>
				<p
					class="flex min-h-12 items-center justify-center gap-1 text-base text-muted"
				>
					Already have an account?
					<NuxtLink to="/login" class="font-bold text-ink underline">
						Sign in
					</NuxtLink>
				</p>
				<UiButton
					variant="success"
					class="w-full"
					:disabled="loading || !isStrongPassword(password)"
					type="submit"
				>
					{{ loading ? "Creating..." : "Continue" }}
				</UiButton>
			</UiActionBar>
		</form>
	</div>
</template>
