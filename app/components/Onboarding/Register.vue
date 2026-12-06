<script setup lang="ts">
// Onboarding step 1 (logged out): email and password, then on the same
// screen the code (SIGNUP_CODE_LENGTH digits) from the confirmation email,
// which has no link. A right code signs in; the page then goes on to step 2
// (or right away, when Supabase needs no confirmation)
const { signUp, verifySignupCode, resendSignupCode } = useAuth();
// A new account takes the language in use now (useLanguage.ts)
const { adoptAccountLanguage } = useLanguage();
const email = ref("");
const password = ref("");
const code = ref("");
const emailSent = ref(false);
// Signing up and checking the code; sending a new code has its own state
const { run, pending, error } = useAction();
const { run: runResend, pending: resending, error: resendError } = useAction();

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

const register = () =>
	run(async () => {
		// Without a session yet, Supabase sent a confirmation email first.
		// Otherwise signed in right away (no confirmation needed): the page
		// goes on
		if (await signUp(email.value, password.value)) {
			emailSent.value = true;
			startResendTimer();
		} else {
			await adoptAccountLanguage();
		}
	});

const verify = async () => {
	// Also called when the last digit is typed: not twice at once
	if (pending.value) return;
	resendError.value = "";
	// Signed in: the page loads the profile and goes on to step 2. A wrong
	// code is cleared
	if (
		!(await run(async () => {
			await verifySignupCode(email.value, code.value);
			await adoptAccountLanguage();
		}))
	) {
		code.value = "";
	}
};

const resent = ref(false);
const resend = async () => {
	error.value = "";
	resent.value = false;
	if (await runResend(() => resendSignupCode(email.value))) {
		resent.value = true;
		code.value = "";
		startResendTimer();
	}
};

// Typo in the address: back to the form, the password stays
const changeEmail = () => {
	emailSent.value = false;
	code.value = "";
	resent.value = false;
	error.value = "";
	resendError.value = "";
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
			<h1 class="type-title">{{ $t("onboarding.register.checkEmail") }}</h1>
			<p class="text-base text-muted">
				<i18n-t keypath="onboarding.register.codeSent" scope="global">
					<template #length>{{ SIGNUP_CODE_LENGTH }}</template>
					<template #email>
						<strong class="text-ink">{{ email }}</strong>
					</template>
				</i18n-t>
				<button
					type="button"
					class="inline-flex min-h-11 cursor-pointer items-center font-bold text-ink underline"
					@click="changeEmail"
				>
					{{ $t("common.change") }}
				</button>
			</p>
			<AuthCodeInput
				v-model="code"
				:label="$t('onboarding.register.codeLabel')"
				@complete="verify"
			/>
			<p class="text-sm text-muted" aria-live="polite">
				<template v-if="resent"
					>{{ $t("onboarding.register.newCodeSent") }}
				</template>
				{{ $t("onboarding.register.noCode") }}
				<span v-if="resendIn > 0">{{
					$t("onboarding.register.sendAgainIn", { seconds: resendIn })
				}}</span>
				<button
					v-else
					type="button"
					class="inline-flex min-h-11 cursor-pointer items-center font-bold text-ink underline disabled:cursor-default"
					:disabled="resending"
					@click="resend"
				>
					{{
						resending
							? $t("common.sending")
							: $t("onboarding.register.sendAgain")
					}}
				</button>
			</p>
			<UiActionBar sticky class="mt-auto">
				<UiAlert v-if="error || resendError" type="error">
					{{ error || resendError }}
				</UiAlert>
				<UiButton
					variant="success"
					class="w-full"
					:disabled="pending || code.length < SIGNUP_CODE_LENGTH"
					type="submit"
				>
					{{ pending ? $t("common.checking") : $t("common.continue") }}
				</UiButton>
			</UiActionBar>
		</form>

		<form v-else class="flex flex-1 flex-col gap-4" @submit.prevent="register">
			<h1 class="type-title">{{ $t("onboarding.register.title") }}</h1>
			<p class="text-base text-muted">
				{{ $t("onboarding.register.intro") }}
			</p>
			<UiFieldGroup>
				<UiInput
					v-model="email"
					:label="$t('common.email')"
					type="email"
					autocomplete="email"
					required
				/>
				<UiInput
					v-model="password"
					:label="$t('common.password')"
					type="password"
					autocomplete="new-password"
					required
				/>
			</UiFieldGroup>
			<AuthPasswordRules :password="password" />
			<UiActionBar sticky class="mt-auto">
				<UiAlert v-if="error" type="error">
					{{ error }}
				</UiAlert>
				<p
					class="flex min-h-12 items-center justify-center gap-1 text-base text-muted"
				>
					{{ $t("onboarding.register.haveAccount") }}
					<NuxtLink to="/login" class="font-bold text-ink underline">
						{{ $t("common.signIn") }}
					</NuxtLink>
				</p>
				<UiButton
					variant="success"
					class="w-full"
					:disabled="pending || !isStrongPassword(password)"
					type="submit"
				>
					{{
						pending ? $t("onboarding.register.creating") : $t("common.continue")
					}}
				</UiButton>
			</UiActionBar>
		</form>
	</div>
</template>
